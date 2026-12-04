import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import pg from 'pg';

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT) || 3000;
const supabaseUrl = process.env.SUPABASE_URL;
const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing. Add it to backend/.env.');
}
if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are missing. Add them to backend/.env.');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('select 1');
    res.json({ api: 'ok', database: 'connected' });
  } catch (error) {
    console.error('Database health check failed:', error.message);
    res.status(503).json({ api: 'ok', database: 'disconnected' });
  }
});

// Verify every protected API request with Supabase Auth. Never trust a role
// or user id supplied in the request body.
async function requireUser(req, res, next) {
  const authorization = req.headers.authorization || '';
  if (!authorization.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }

  try {
    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabasePublishableKey,
        Authorization: authorization,
      },
    });
    if (!authResponse.ok) {
      return res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
    }
    req.authUser = await authResponse.json();
    next();
  } catch (error) {
    console.error('Could not verify Supabase session:', error.message);
    res.status(503).json({ error: 'Could not verify your session right now.' });
  }
}

app.use('/api', requireUser);

app.get('/api/me', async (req, res) => {
  try {
    const [profileResult, rolesResult] = await Promise.all([
      pool.query(
        `select id, email, full_name as "fullName", student_id as "studentId",
                avatar_path as "avatarPath", created_at as "createdAt"
         from public.profiles where id = $1`,
        [req.authUser.id]
      ),
      pool.query(
        `select role, scope_type as "scopeType", scope_id as "scopeId"
         from public.role_assignments where user_id = $1 order by role, scope_type, scope_id`,
        [req.authUser.id]
      ),
    ]);
    const profile = profileResult.rows[0];
    if (!profile) return res.status(404).json({ error: 'Profile not found.' });
    res.json({ profile, roles: rolesResult.rows });
  } catch (error) {
    console.error('Could not load profile:', error.message);
    res.status(500).json({ error: 'Could not load your profile.' });
  }
});

app.patch('/api/me/profile', async (req, res) => {
  const { fullName, avatarPath } = req.body;
  const hasFullName = typeof fullName === 'string';
  const hasAvatarPath = typeof avatarPath === 'string';
  if (!hasFullName && !hasAvatarPath) {
    return res.status(400).json({ error: 'Provide a name or profile photo to save.' });
  }
  if (hasFullName && (fullName.trim().length < 2 || fullName.trim().length > 80)) {
    return res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
  }
  if (hasAvatarPath && (
    !avatarPath.startsWith(`${req.authUser.id}/avatar-`)
    || avatarPath.includes('..')
    || !/\.(jpg|jpeg|png|webp)$/i.test(avatarPath)
  )) {
    return res.status(400).json({ error: 'Choose a valid profile photo.' });
  }

  try {
    const result = await pool.query(
      `update public.profiles
       set full_name = coalesce($1, full_name),
           avatar_path = coalesce($2, avatar_path)
       where id = $3
       returning id, email, full_name as "fullName", student_id as "studentId",
                 avatar_path as "avatarPath", created_at as "createdAt"`,
      [hasFullName ? fullName.trim() : null, hasAvatarPath ? avatarPath : null, req.authUser.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Profile not found.' });
    res.json({ profile: result.rows[0] });
  } catch (error) {
    console.error('Could not update profile:', error.message);
    res.status(500).json({ error: 'Could not update your profile.' });
  }
});

app.get('/api/venues', async (_req, res) => {
  try {
    const result = await pool.query(
      `select id, title, building, floor, category, description, capacity
       from public.venues
       order by building nulls last, title`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Could not load venues:', error.message);
    res.status(500).json({ error: 'Could not load venues from the database.' });
  }
});

app.get('/api/booking-requests', async (req, res) => {
  try {
    const result = await pool.query(
      `select id, resource_id as "resourceId", resource_title as "resourceTitle",
              admin_hub as "adminHub", requester, day, time_slot as "timeSlot",
              notes, status, permit_code as "permitCode"
       from public.booking_requests
       where user_id = $1
       order by created_at desc`,
      [req.authUser.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Could not load booking requests:', error.message);
    res.status(500).json({ error: 'Could not load booking requests.' });
  }
});

app.post('/api/booking-requests', async (req, res) => {
  const { resourceId, resourceTitle, adminHub, day, timeSlot, notes } = req.body;
  const requiredText = [resourceId, resourceTitle, adminHub, timeSlot, notes];
  if (!requiredText.every((value) => typeof value === 'string' && value.trim())) {
    return res.status(400).json({ error: 'Please provide the resource, time slot, and notes.' });
  }
  if (day != null && typeof day !== 'string') {
    return res.status(400).json({ error: 'Day must be text or null.' });
  }

  try {
    const profileResult = await pool.query(
      'select full_name, student_id from public.profiles where id = $1',
      [req.authUser.id]
    );
    const profile = profileResult.rows[0];
    if (!profile) return res.status(403).json({ error: 'Your student profile is not ready yet.' });
    const requester = profile.student_id
      ? `${profile.full_name} (${profile.student_id})`
      : profile.full_name;

    const result = await pool.query(
      `insert into public.booking_requests
         (user_id, resource_id, resource_title, admin_hub, requester, day, time_slot, notes)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       returning id, resource_id as "resourceId", resource_title as "resourceTitle",
                 admin_hub as "adminHub", requester, day, time_slot as "timeSlot",
                 notes, status, permit_code as "permitCode"`,
      [req.authUser.id, resourceId.trim(), resourceTitle.trim(), adminHub.trim(), requester, day || null, timeSlot.trim(), notes.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Could not save booking request:', error.message);
    res.status(500).json({ error: 'Could not save booking request.' });
  }
});

app.listen(port, () => {
  console.log(`Campus Nexa API listening on http://localhost:${port}`);
});

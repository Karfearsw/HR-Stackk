require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const multer = require('multer');
const path = require('path');

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 3001;

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// --- Auth (Simplified) ---
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  
  // Create user if not exists (FOR DEMO ONLY - easier testing)
  if (req.body.createIfMissing) {
      // Check if exists
      let user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
          user = await prisma.user.create({
              data: {
                  email,
                  password,
                  firstName: 'New',
                  lastName: 'Agent',
                  role: 'AGENT'
              }
          });
      }
      return res.json({ user });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  // In real app, return JWT
  res.json({ user });
});

// --- Onboarding ---
app.get('/api/onboarding/:userId', async (req, res) => {
  const { userId } = req.params;
  
  // Get all tasks
  const tasks = await prisma.onboardingTask.findMany({
    orderBy: { order: 'asc' },
    include: {
      progress: {
        where: { userId }
      }
    }
  });

  // Transform to include 'completed' status
  const checklist = tasks.map(task => ({
    ...task,
    completed: task.progress.length > 0 && task.progress[0].completed
  }));

  res.json(checklist);
});

app.post('/api/onboarding/:userId/complete', async (req, res) => {
  const { userId } = req.params;
  const { taskId, completed } = req.body;
  
  const progress = await prisma.onboardingProgress.upsert({
    where: {
      userId_taskId: { userId, taskId }
    },
    update: {
      completed,
      completedAt: completed ? new Date() : null
    },
    create: {
      userId,
      taskId,
      completed,
      completedAt: completed ? new Date() : null
    }
  });
  
  res.json(progress);
});

app.post('/api/onboarding/:userId/tasks/:taskId/submit', async (req, res) => {
  const { userId, taskId } = req.params
  const task = await prisma.onboardingTask.findUnique({ where: { id: taskId } })
  if (!task) return res.status(404).json({ error: 'Task not found' })
  const fields = task.requiredFields ? JSON.parse(task.requiredFields) : []
  const body = req.body || {}
  for (const f of fields) {
    if (f.required && (body[f.name] === undefined || body[f.name] === null || body[f.name] === '')) {
      return res.status(400).json({ error: `Missing field ${f.name}` })
    }
    if (f.name === 'ack' && body[f.name] !== true) {
      return res.status(400).json({ error: 'Acknowledgment required' })
    }
  }
  await prisma.formSubmission.create({
    data: {
      userId,
      taskId,
      data: JSON.stringify(body)
    }
  })
  const progress = await prisma.onboardingProgress.upsert({
    where: { userId_taskId: { userId, taskId } },
    update: { completed: true, completedAt: new Date() },
    create: { userId, taskId, completed: true, completedAt: new Date() }
  })
  res.json(progress)
})

app.post('/api/onboarding/:userId/tasks/:taskId/upload', upload.single('file'), async (req, res) => {
  const { userId, taskId } = req.params;
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const fileUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
  
  // Create Document record
  const doc = await prisma.document.create({
    data: {
      title: req.file.originalname,
      type: 'UPLOAD',
      url: fileUrl,
      userId,
      taskId
    }
  });

  // Mark task as completed
  await prisma.onboardingProgress.upsert({
    where: { userId_taskId: { userId, taskId } },
    update: { completed: true, completedAt: new Date() },
    create: { userId, taskId, completed: true, completedAt: new Date() }
  });

  res.json({ doc, fileUrl });
});

// --- Deals / Commissions ---
app.get('/api/deals/:agentId', async (req, res) => {
  const { agentId } = req.params;
  const deals = await prisma.deal.findMany({
    where: { agentId },
    orderBy: { dealDate: 'desc' }
  });
  res.json(deals);
});

app.post('/api/deals', async (req, res) => {
  const { agentId, propertyAddress, salePrice, commissionRate, dealDate } = req.body;
  
  const commissionAmount = salePrice * (commissionRate / 100);
  
  const deal = await prisma.deal.create({
    data: {
      agentId,
      propertyAddress,
      salePrice: parseFloat(salePrice),
      commissionRate: parseFloat(commissionRate),
      commissionAmount,
      dealDate: new Date(dealDate),
      status: 'PENDING'
    }
  });
  
  res.json(deal);
});

// --- Resources ---
app.get('/api/resources', async (req, res) => {
  const resources = await prisma.resource.findMany();
  res.json(resources);
});

// --- Admin ---
app.get('/api/admin/agents', async (req, res) => {
    // Basic protection (check role in real app)
    const agents = await prisma.user.findMany({
        where: { role: 'AGENT' }
    });
    res.json(agents);
});

// Admin: Onboarding overview (users with % complete and missing tasks)
app.get('/api/admin/onboarding-overview', async (req, res) => {
  const users = await prisma.user.findMany({ where: { role: 'AGENT' } })
  const tasks = await prisma.onboardingTask.findMany({ where: { OR: [{ requiredFor: 'AGENT' }, { requiredFor: 'ALL' }] } })
  const taskIds = tasks.map(t => t.id)

  const overview = []
  for (const u of users) {
    const progress = await prisma.onboardingProgress.findMany({
      where: { userId: u.id, taskId: { in: taskIds }, completed: true }
    })
    const completedCount = progress.length
    const total = taskIds.length
    const percent = total ? Math.round((completedCount / total) * 100) : 0
    const missing = total - completedCount
    overview.push({
      userId: u.id,
      name: `${u.firstName} ${u.lastName}`,
      email: u.email,
      percent,
      missing
    })
  }
  res.json(overview)
})

// Admin: deals overview grouped by agent
app.get('/api/admin/deals-overview', async (req, res) => {
  const deals = await prisma.deal.findMany({ orderBy: { dealDate: 'desc' } })
  const users = await prisma.user.findMany()
  const userMap = new Map(users.map(u => [u.id, `${u.firstName} ${u.lastName}`]))
  const grouped = {}
  for (const d of deals) {
    grouped[d.agentId] ||= { agentId: d.agentId, agentName: userMap.get(d.agentId) || 'Unknown', count: 0, totalSale: 0, totalCommission: 0, paid: 0, pending: 0, approved: 0 }
    const g = grouped[d.agentId]
    g.count++
    g.totalSale += d.salePrice
    g.totalCommission += d.commissionAmount
    if (d.status === 'PAID') g.paid++
    if (d.status === 'PENDING') g.pending++
    if (d.status === 'APPROVED') g.approved++
  }
  res.json(Object.values(grouped))
})

// Admin: update deal status
app.patch('/api/deals/:id/status', async (req, res) => {
  const { id } = req.params
  const { status } = req.body
  const allowed = ['PENDING', 'APPROVED', 'PAID']
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' })
  const updated = await prisma.deal.update({ where: { id }, data: { status } })
  res.json(updated)
})

// Admin: manage resources
app.post('/api/resources', async (req, res) => {
  const { title, category, content, fileUrl } = req.body
  const resource = await prisma.resource.create({ data: { title, category, content, fileUrl } })
  res.json(resource)
})
app.delete('/api/resources/:id', async (req, res) => {
  const { id } = req.params
  await prisma.resource.delete({ where: { id } })
  res.json({ ok: true })
})

// Admin: export deals CSV
app.get('/api/admin/export/deals', async (req, res) => {
  const deals = await prisma.deal.findMany({ orderBy: { dealDate: 'desc' } })
  const header = ['id','agentId','propertyAddress','salePrice','commissionRate','commissionAmount','status','dealDate']
  const rows = deals.map(d => [d.id, d.agentId, d.propertyAddress, d.salePrice, d.commissionRate, d.commissionAmount, d.status, d.dealDate.toISOString()])
  const csv = [header.join(','), ...rows.map(r=>r.join(','))].join('\n')
  res.setHeader('Content-Type','text/csv')
  res.setHeader('Content-Disposition','attachment; filename=\"deals.csv\"')
  res.send(csv)
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

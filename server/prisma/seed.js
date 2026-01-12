require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: 'admin@hrstackk.com' },
    update: {},
    create: {
      email: 'admin@hrstackk.com',
      password: 'admin',
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
    },
  })

  console.log({ admin })

  const tasks = [
    { title: 'Sign Independent Contractor Agreement', requiredFor: 'AGENT', order: 1, type: 'FORM', requiredFields: JSON.stringify([
      { name: 'fullName', type: 'text', label: 'Full Name', required: true },
      { name: 'email', type: 'email', label: 'Email', required: true },
      { name: 'date', type: 'date', label: 'Date', required: true },
      { name: 'ack', type: 'checkbox', label: 'I agree to the ICA terms', required: true },
      { name: 'signature', type: 'text', label: 'Type your signature', required: true }
    ]) },
    { title: 'Upload Real Estate License', requiredFor: 'AGENT', order: 2, type: 'UPLOAD' },
    { title: 'Complete W-9 Form', requiredFor: 'ALL', order: 3, type: 'UPLOAD' },
    { title: 'Set up company email signature', requiredFor: 'ALL', order: 4 },
    { title: 'Login to CRM and MLS', requiredFor: 'AGENT', order: 5 },
  ]

  for (const task of tasks) {
    const existing = await prisma.onboardingTask.findFirst({
      where: { title: task.title }
    })
    if (!existing) {
      await prisma.onboardingTask.create({ data: task })
    } else {
      await prisma.onboardingTask.update({
        where: { id: existing.id },
        data: {
          requiredFor: task.requiredFor,
          order: task.order ?? existing.order,
          type: task.type ?? existing.type,
          requiredFields: task.requiredFields ?? existing.requiredFields,
          description: task.description ?? existing.description
        }
      })
    }
  }
  console.log('Seeded tasks')

  const resources = [
    { title: 'Code of Conduct', category: 'REGULATION', content: 'We treat all clients with respect. We adhere strictly to Fair Housing Laws. No steering, no discrimination.' },
    { title: 'Commission Policy', category: 'REGULATION', content: 'Commissions are paid out 48 hours after the brokerage receives the check from the Title Company. Splits are calculated based on your tier.' },
    { title: 'Communication Standard', category: 'REGULATION', content: 'All client calls must be returned within 4 hours. If you are unavailable, notify the office manager.' },
    { title: 'Open House Procedures', category: 'REGULATION', content: 'Agents must arrive 30 mins early. Signs must be placed at key intersections. Safety protocols apply.' }
  ]
  for (const r of resources) {
    const existingRes = await prisma.resource.findFirst({ where: { title: r.title } })
    if (!existingRes) {
      await prisma.resource.create({ data: r })
    }
  }
  console.log('Seeded resources')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })

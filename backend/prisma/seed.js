import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const defaultPassword = await bcrypt.hash('GovPass@123', 10);

  const officials = [
    {
      email: 'roads.officer@localgov.in',
      full_name: 'Rajesh Kulkarni',
      designation: 'Senior Road Engineer',
      department: 'Roads & Public Works',
      phone: '+91-9822011101',
    },
    {
      email: 'traffic.officer@localgov.in',
      full_name: 'Sneha Deshmukh',
      designation: 'Traffic & Transport Inspector',
      department: 'Traffic & Transport',
      phone: '+91-9822011102',
    },
    {
      email: 'enforcement.officer@localgov.in',
      full_name: 'Vikram Joshi',
      designation: 'Parking & Enforcement Officer',
      department: 'Traffic & Enforcement',
      phone: '+91-9822011103',
    },
    {
      email: 'infra.officer@localgov.in',
      full_name: 'Ananya Gokhale',
      designation: 'Structural & Civil Inspector',
      department: 'Urban Infrastructure',
      phone: '+91-9822011104',
    },
    {
      email: 'power.officer@localgov.in',
      full_name: 'Prashant Patil',
      designation: 'Electrical Safety Engineer',
      department: 'Electricity & Power',
      phone: '+91-9822011105',
    },
    {
      email: 'parks.officer@localgov.in',
      full_name: 'Meera Chitale',
      designation: 'Horticulture & Parks Officer',
      department: 'Parks & Forestry',
      phone: '+91-9822011106',
    },
    {
      email: 'sanitation.officer@localgov.in',
      full_name: 'Suresh Jadhav',
      designation: 'Chief Sanitation Inspector',
      department: 'Sanitation & Waste Management',
      phone: '+91-9822011107',
    },
    {
      email: 'maintenance.officer@localgov.in',
      full_name: 'Kavita Bhosale',
      designation: 'Municipal Maintenance Supervisor',
      department: 'Municipal Maintenance',
      phone: '+91-9822011108',
    },
  ];

  console.log('Seeding Government Official accounts...');

  for (const official of officials) {
    await prisma.govOfficial.upsert({
      where: { email: official.email },
      update: {
        full_name: official.full_name,
        designation: official.designation,
        department: official.department,
        phone: official.phone,
      },
      create: {
        ...official,
        password: defaultPassword,
      },
    });
  }

  console.log(`Seeded ${officials.length} Government Official accounts successfully.`);
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

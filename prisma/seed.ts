import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create service categories
  const categories = [
    // 1. Home Services
    { name: 'Home Services', icon: '🏠' },
    { name: 'Cleaning', icon: '🧹' },
    { name: 'Laundry & ironing', icon: '🧺' },
    { name: 'Yard work / gardening', icon: '🌳' },
    { name: 'House sitting', icon: '🏡' },
    { name: 'Plumbing', icon: '🔧' },
    { name: 'Electrical repair', icon: '⚡' },
    { name: 'Painting', icon: '🎨' },
    { name: 'Home renovation', icon: '🏗️' },
    { name: 'Appliance repair', icon: '🔌' },
    { name: 'Pest control', icon: '🐜' },
    { name: 'Carpentry / furniture repair', icon: '🪚' },

    // 2. Personal Care
    { name: 'Personal Care', icon: '🧍' },
    { name: 'Hairdressing', icon: '💇' },
    { name: 'Barber services', icon: '💈' },
    { name: 'Nail services', icon: '💅' },
    { name: 'Make-up', icon: '💄' },
    { name: 'Massage therapy', icon: '💆' },
    { name: 'Spa treatments', icon: '🧖' },
    { name: 'Personal trainer', icon: '🏋️' },
    { name: 'Weight-loss coaching', icon: '📉' },

    // 3. Professional Services
    { name: 'Professional Services', icon: '💼' },
    { name: 'Graphic design', icon: '🎨' },
    { name: 'Web design', icon: '💻' },
    { name: 'Software development', icon: '🧑‍💻' },
    { name: 'Photography', icon: '📸' },
    { name: 'Videography', icon: '🎥' },
    { name: 'Accounting', icon: '🧾' },
    { name: 'Legal services', icon: '⚖️' },
    { name: 'Business consulting', icon: '📊' },
    { name: 'Tax filing', icon: '🧮' },
    { name: 'CV writing', icon: '📄' },

    // 4. Food & Catering
    { name: 'Food & Catering', icon: '🍽️' },
    { name: 'Catering services', icon: '🍛' },
    { name: 'Home-cooked meal delivery', icon: '🏠' },
    { name: 'Bakers (cakes, pastries)', icon: '🎂' },
    { name: 'Event meals', icon: '🍱' },
    { name: 'Meal prep services', icon: '🥗' },

    // 5. Transport & Delivery
    { name: 'Transport & Delivery', icon: '🚚' },
    { name: 'Taxi drivers', icon: '🚕' },
    { name: 'Car hire', icon: '🚗' },
    { name: 'Delivery services', icon: '📦' },
    { name: 'Motorcycle delivery', icon: '🏍️' },
    { name: 'Courier services', icon: '✉️' },
    { name: 'Moving services', icon: '🚛' },
    { name: 'Truck hire', icon: '🚚' },

    // 6. Health & Wellness
    { name: 'Health & Wellness', icon: '🩺' },
    { name: 'Nurse services', icon: '👩‍⚕️' },
    { name: 'Home care / caregiver', icon: '🤝' },
    { name: 'Physiotherapy', icon: '🦵' },
    { name: 'Nutritionist', icon: '🥦' },
    { name: 'First aid services', icon: '⛑️' },

    // 7. Events & Entertainment
    { name: 'Events & Entertainment', icon: '🎉' },
    { name: 'DJ services', icon: '🎧' },
    { name: 'Live band / musicians', icon: '🎵' },
    { name: 'MCs', icon: '🎤' },
    { name: 'Event planning', icon: '📅' },
    { name: 'Decor', icon: '🪅' },
    { name: 'Sound equipment hire', icon: '🔊' },
    { name: 'Tent & chair hire', icon: '⛺' },
    { name: 'Photobooth hire', icon: '📷' },

    // 8. Repairs & Maintenance
    { name: 'Repairs & Maintenance', icon: '🛠️' },
    { name: 'Phone repair', icon: '📱' },
    { name: 'Laptop repair', icon: '💻' },
    { name: 'TV repair', icon: '📺' },
    { name: 'Electronics', icon: '🔋' },
    { name: 'Scooter/bike repair', icon: '🚲' },
    { name: 'Car mechanics', icon: '🧰' },
    { name: 'Panel beating', icon: '🔨' },
    { name: 'Tyre services', icon: '🛞' },

    // 9. Construction & Skilled Labour
    { name: 'Construction & Skilled Labour', icon: '🚧' },
    { name: 'Bricklaying', icon: '🧱' },
    { name: 'Welding', icon: '⚙️' },
    { name: 'Roofing', icon: '🏘️' },
    { name: 'Tiling', icon: '🧩' },
    { name: 'Electrical installation', icon: '💡' },
    { name: 'Borehole drilling', icon: '💧' },
    { name: 'Solar installation', icon: '🔆' },

    // 10. Child & Family Services
    { name: 'Child & Family Services', icon: '👨‍👩‍👧' },
    { name: 'Babysitting', icon: '🍼' },
    { name: 'Nanny services', icon: '👶' },
    { name: 'Elderly care', icon: '👴' },
    { name: 'Homework tutoring', icon: '📖' },
    { name: 'House helpers', icon: '🧽' },

    // 11. Education & Training
    { name: 'Education & Training', icon: '🎓' },
    { name: 'Tutors (Maths, Science, English, ICT, etc.)', icon: '📚' },
    { name: 'Music lessons', icon: '🎼' },
    { name: 'Driving lessons', icon: '🚗' },
    { name: 'Vocational training', icon: '🛠️' },
    { name: 'Computer lessons', icon: '🖥️' },

    // 12. Sales & Supply
    { name: 'Sales & Supply', icon: '🛒' },
    { name: 'Meat supply', icon: '🥩' },
    { name: 'Vegetables & grocery suppliers', icon: '🥕' },
    { name: 'Charcoal suppliers', icon: '🪵' },
    { name: 'Construction materials', icon: '🧱' },
    { name: 'Wholesale sellers', icon: '📦' },
    { name: 'Home essentials suppliers', icon: '🏠' },

    // 13. Farming & Agriculture
    { name: 'Farming & Agriculture', icon: '🚜' },
    { name: 'Crop buyers', icon: '🌾' },
    { name: 'Cattle buyers', icon: '🐄' },
    { name: 'Chicken suppliers', icon: '🐔' },
    { name: 'Feed suppliers', icon: '🌽' },
    { name: 'Farm workers', icon: '👨‍🌾' },
    { name: 'Agro consultancy', icon: '📋' },

    // 14. Fashion & Clothing
    { name: 'Fashion & Clothing', icon: '👗' },
    { name: 'Tailors', icon: '✂️' },
    { name: 'Fashion designers', icon: '🧵' },
    { name: 'Shoe repair', icon: '👞' },
    { name: 'Clothing sellers', icon: '👚' },
    { name: 'Uniform makers', icon: '🎽' },

    // 15. Tech & Digital Services
    { name: 'Tech & Digital Services', icon: '🌐' },
    { name: 'Social media management', icon: '📱' },
    { name: 'SEO', icon: '🔍' },
    { name: 'Digital marketing', icon: '📣' },
    { name: 'Ads management', icon: '📊' },
    { name: 'Content creation', icon: '✏️' },
    { name: 'App/website maintenance', icon: '🛠️' },

    // 16. Pets & Animals
    { name: 'Pets & Animals', icon: '🐾' },
    { name: 'Pet grooming', icon: '✂️' },
    { name: 'Pet training', icon: '🐕' },
    { name: 'Veterinary services', icon: '🐈' },
    { name: 'Animal feed suppliers', icon: '🥫' },

    // 17. Cleaning & Sanitation
    { name: 'Cleaning & Sanitation', icon: '🧼' },
    { name: 'Deep cleaning', icon: '🧽' },
    { name: 'Office cleaning', icon: '🏢' },
    { name: 'Sanitary bin services', icon: '🗑️' },
    { name: 'Garbage collection', icon: '🚮' },
    { name: 'Fumigation', icon: '💨' },

    // 18. Miscellaneous
    { name: 'Miscellaneous', icon: '✨' },
    { name: 'Freelancers', icon: '🧑‍💻' },
    { name: 'Volunteers', icon: '🤲' },
    { name: 'Assistants', icon: '🧑‍💼' },
    { name: 'Custom or special requests', icon: '🧩' },
  ];

  console.log('Creating categories...');
  for (const category of categories) {
    await prisma.serviceCategory.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    });
  }

  // If SEED_ONLY=categories is set, skip the rest of the seed data
  if (process.env.SEED_ONLY === 'categories') {
    console.log('SEED_ONLY=categories set. Skipping users, organizations, providers and services.');
    console.log('🎉 Category seeding completed successfully!');
    return;
  }

  // Create admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@myfinder.com' },
    update: {},
    create: {
      clerkUserId: 'seed_admin_clerk_id',
      email: 'admin@myfinder.com',
      name: 'Admin User',
      role: 'ADMIN',
    },
  });

  console.log('✅ Admin user created:', admin.email);

  // Create sample provider user
  const providerUser = await prisma.user.upsert({
    where: { email: 'provider@example.com' },
    update: {},
    create: {
      clerkUserId: 'seed_provider_clerk_id',
      email: 'provider@example.com',
      name: 'John Doe',
      role: 'PROVIDER',
      phone: '+260971234567',
    },
  });

  console.log('✅ Provider user created:', providerUser.email);

  // Create sample organization
  const organization = await prisma.organization.create({
    data: {
      name: 'Sample Church',
      description: 'A sample church organization',
      createdById: admin.id,
    },
  });

  console.log('✅ Organization created:', organization.name);

  // Create sample group
  const group = await prisma.group.create({
    data: {
      name: 'Men\'s Fellowship',
      description: 'Men\'s group within the church',
      organizationId: organization.id,
    },
  });

  console.log('✅ Group created:', group.name);

  // Get plumbing category
  const plumbingCategory = await prisma.serviceCategory.findUnique({
    where: { name: 'Plumbing' },
  });

  // Create sample provider
  const provider = await prisma.provider.create({
    data: {
      userId: providerUser.id,
      name: 'John\'s Plumbing Services',
      bio: 'Professional plumber with 10 years of experience',
      address: 'Lusaka, Zambia',
      phone: '+260971234567',
      whatsapp: '+260971234567',
      email: 'john@plumbing.com',
      priceRangeMin: 100,
      priceRangeMax: 500,
      categoryId: plumbingCategory?.id,
      latitude: -15.4167, // Lusaka coordinates
      longitude: 28.2833,
      subscriptionPlan: 'FREE',
    },
  });

  console.log('✅ Provider created:', provider.name);

  // Create sample services
  await prisma.service.createMany({
    data: [
      {
        providerId: provider.id,
        categoryId: plumbingCategory?.id,
        title: 'Pipe Repair',
        description: 'Fix leaking pipes and water damage',
        price: '150',
      },
      {
        providerId: provider.id,
        categoryId: plumbingCategory?.id,
        title: 'Toilet Installation',
        description: 'Install new toilets and fixtures',
        price: '300',
      },
    ],
  });

  console.log('✅ Services created');

  console.log('🎉 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@jukebox.com' },
    update: {},
    create: {
      email: 'admin@jukebox.com',
      passwordHash: adminPassword,
      name: 'Admin',
      role: 'ADMIN',
      wallet: { create: { balance: 0 } },
    },
  });
  console.log('Admin created:', admin.email);

  // 2. Create bar owner user
  const barOwnerPassword = await bcrypt.hash('owner123', 12);
  const barOwner = await prisma.user.upsert({
    where: { email: 'owner@bardo.ze.com' },
    update: {},
    create: {
      email: 'owner@bardo.ze.com',
      passwordHash: barOwnerPassword,
      name: 'Zé da Silva',
      role: 'BAR_OWNER',
      phone: '+5511999990001',
      wallet: { create: { balance: 0 } },
    },
  });
  console.log('Bar owner created:', barOwner.email);

  // 3. Create venue
  const venue = await prisma.venue.upsert({
    where: { ownerId: barOwner.id },
    update: {},
    create: {
      name: 'Bar do Zé',
      address: 'Rua Augusta, 1234',
      city: 'São Paulo',
      state: 'SP',
      country: 'BR',
      phone: '+551133334444',
      ownerId: barOwner.id,
    },
  });
  console.log('Venue created:', venue.name);

  // 4. Create song pricing
  await prisma.songPricing.upsert({
    where: { venueId: venue.id },
    update: {},
    create: {
      venueId: venue.id,
      basePrice: 200,       // R$2.00
      skipQueuePrice: 500,  // R$5.00
    },
  });

  // 5. Create commission config
  await prisma.commissionConfig.upsert({
    where: { venueId: venue.id },
    update: {},
    create: {
      venueId: venue.id,
      affiliateRate: 0.20,
      barOwnerRate: 0.50,
      platformRate: 0.30,
      referralBonusRate: 0.10,
      referralBonusMonths: 3,
    },
  });

  // 6. Create machine
  const machine = await prisma.machine.upsert({
    where: { apiKey: 'machine-key-001' },
    update: {},
    create: {
      name: 'Jukebox 1 - Salão Principal',
      deviceType: 'ANDROID_TV',
      status: 'ONLINE',
      lastHeartbeat: new Date(),
      venueId: venue.id,
      apiKey: 'machine-key-001',
    },
  });
  console.log('Machine created:', machine.name);

  // 7. Create genres
  const genreNames = ['Sertanejo', 'Funk', 'Rock', 'Pop', 'MPB'];
  const genres: Record<string, any> = {};
  for (const name of genreNames) {
    genres[name] = await prisma.genre.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log('Genres created:', genreNames.join(', '));

  // 8. Create artists and songs
  const artistsData = [
    {
      name: 'Chitãozinho & Xororó',
      songs: [
        { title: 'Evidências', duration: 275, genre: 'Sertanejo' },
        { title: 'Fio de Cabelo', duration: 240, genre: 'Sertanejo' },
        { title: 'No Rancho Fundo', duration: 210, genre: 'Sertanejo' },
        { title: 'Galopeira', duration: 195, genre: 'Sertanejo' },
        { title: 'Brincar de Ser Feliz', duration: 230, genre: 'Sertanejo' },
      ],
    },
    {
      name: 'Marília Mendonça',
      songs: [
        { title: 'Infiel', duration: 190, genre: 'Sertanejo' },
        { title: 'Gravity', duration: 220, genre: 'Sertanejo' },
        { title: 'Leão', duration: 202, genre: 'Sertanejo' },
        { title: 'Todo Mundo Vai Sofrer', duration: 185, genre: 'Sertanejo' },
        { title: 'De Quem É a Culpa', duration: 210, genre: 'Sertanejo' },
      ],
    },
    {
      name: 'Charlie Brown Jr.',
      songs: [
        { title: 'Céu Azul', duration: 308, genre: 'Rock' },
        { title: 'Só os Loucos Sabem', duration: 245, genre: 'Rock' },
        { title: 'Lugar ao Sol', duration: 280, genre: 'Rock' },
        { title: 'Dias de Luta, Dias de Glória', duration: 230, genre: 'Rock' },
        { title: 'Não É Sério', duration: 255, genre: 'Rock' },
      ],
    },
  ];

  for (const artistData of artistsData) {
    const artist = await prisma.artist.create({
      data: { name: artistData.name },
    });

    for (const songData of artistData.songs) {
      await prisma.song.create({
        data: {
          title: songData.title,
          duration: songData.duration,
          fileUrl: `https://storage.jukebox.app/songs/${songData.title.toLowerCase().replace(/\s/g, '-')}.mp3`,
          coverUrl: `https://storage.jukebox.app/covers/${artist.name.toLowerCase().replace(/\s/g, '-')}.jpg`,
          fileSize: songData.duration * 16000, // ~128kbps estimate
          artistId: artist.id,
          genres: {
            create: [{ genreId: genres[songData.genre].id }],
          },
        },
      });
    }
    console.log(`Artist "${artistData.name}" with ${artistData.songs.length} songs created`);
  }

  // 9. Create sample customer with wallet balance
  const customerPassword = await bcrypt.hash('customer123', 12);
  const customer = await prisma.user.upsert({
    where: { email: 'joao@email.com' },
    update: {},
    create: {
      email: 'joao@email.com',
      passwordHash: customerPassword,
      name: 'João Santos',
      role: 'CUSTOMER',
      phone: '+5511999990002',
      wallet: { create: { balance: 2000 } }, // R$20.00
    },
  });
  console.log('Customer created:', customer.email, '(R$20.00 balance)');

  // 10. Create sample affiliate
  const affiliatePassword = await bcrypt.hash('affiliate123', 12);
  const affiliateUser = await prisma.user.upsert({
    where: { email: 'maria@email.com' },
    update: {},
    create: {
      email: 'maria@email.com',
      passwordHash: affiliatePassword,
      name: 'Maria Oliveira',
      role: 'AFFILIATE',
      phone: '+5511999990003',
      wallet: { create: { balance: 0 } },
    },
  });

  await prisma.affiliate.upsert({
    where: { userId: affiliateUser.id },
    update: {},
    create: {
      userId: affiliateUser.id,
      venueId: venue.id,
      qrCode: 'MARIA001',
      commissionRate: 0.20,
    },
  });
  console.log('Affiliate created:', affiliateUser.email);

  console.log('\nSeed completed successfully!');
  console.log('\nTest accounts:');
  console.log('  Admin:     admin@jukebox.com / admin123');
  console.log('  Bar Owner: owner@bardo.ze.com / owner123');
  console.log('  Customer:  joao@email.com / customer123');
  console.log('  Affiliate: maria@email.com / affiliate123');
  console.log(`  Machine API Key: machine-key-001`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

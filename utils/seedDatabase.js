const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Game = require('../models/Game');

dotenv.config();

// ==========================================
// Conectar a MongoDB
// ==========================================
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Conectado');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

// ==========================================
// Crear usuario administrador
// ==========================================
const createAdminUser = async () => {
  try {
    const adminExists = await User.findOne({ role: 'admin' });

    if (adminExists) {
      console.log('⚠️  El usuario administrador ya existe');
      return adminExists;
    }

    const admin = await User.create({
      username: 'admin',
      email: process.env.ADMIN_EMAIL || 'admin@gameverso.com',
      password: process.env.ADMIN_PASSWORD || 'Admin123!',
      firstName: 'Admin',
      lastName: 'GameVerso',
      role: 'admin',
      isVerified: true,
      isActive: true
    });

    console.log('✅ Usuario administrador creado exitosamente');
    console.log('📧 Email:', admin.email);
    console.log('🔑 Contraseña:', process.env.ADMIN_PASSWORD || 'Admin123!');
    return admin;

  } catch (error) {
    console.error('❌ Error al crear admin:', error);
  }
};

// ==========================================
// Datos de juegos de ejemplo
// ==========================================
const sampleGames = [
  {
    title: "Cyber Nexus 2084",
    category: "RPG",
    price: 59.99,
    discount: 20,
    rating: 4.8,
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&q=80",
    description: "Sumérgete en un mundo cyberpunk futurista donde tus decisiones moldean el destino de la humanidad.",
    platforms: ["PC", "PS5", "Xbox"],
    releaseDate: "2024",
    tags: ["Acción", "RPG", "Mundo Abierto", "Sci-Fi"],
    stock: 1000,
    isFeatured: true,
    developer: "Epic Studios",
    publisher: "GameVerse Publishing",
    requirements: {
      minimum: {
        os: "Windows 10 64-bit",
        processor: "Intel Core i5-6600K",
        memory: "8 GB RAM",
        graphics: "NVIDIA GTX 1060 6GB",
        storage: "45 GB"
      },
      recommended: {
        os: "Windows 11 64-bit",
        processor: "Intel Core i7-8700K",
        memory: "16 GB RAM",
        graphics: "NVIDIA RTX 3070 8GB",
        storage: "45 GB SSD"
      }
    }
  },
  {
    title: "Stellar Warriors",
    category: "Acción",
    price: 49.99,
    discount: 15,
    rating: 4.6,
    image: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&q=80",
    description: "Batalla épica espacial con gráficos de última generación y combates intensos.",
    platforms: ["PC", "PS5"],
    releaseDate: "2024",
    tags: ["Acción", "Shooter", "Multijugador", "Espacio"],
    stock: 850,
    isFeatured: true
  },
  {
    title: "Mystic Legends",
    category: "Aventura",
    price: 39.99,
    discount: 25,
    rating: 4.9,
    image: "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&q=80",
    description: "Explora reinos mágicos y descubre secretos ancestrales en esta aventura épica.",
    platforms: ["PC", "Switch", "PS5"],
    releaseDate: "2024",
    tags: ["Aventura", "Fantasía", "Puzzle", "Historia"],
    stock: 750,
    isFeatured: true
  },
  {
    title: "Racing Fury Pro",
    category: "Carreras",
    price: 44.99,
    discount: 10,
    rating: 4.5,
    image: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=800&q=80",
    description: "La experiencia de carreras más realista con física avanzada.",
    platforms: ["PC", "Xbox", "PS5"],
    releaseDate: "2024",
    tags: ["Carreras", "Simulación", "Multijugador"],
    stock: 920
  },
  {
    title: "Shadow Assassin",
    category: "Sigilo",
    price: 54.99,
    discount: 30,
    rating: 4.7,
    image: "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=800&q=80",
    description: "Conviértete en el asesino definitivo en este juego de sigilo y estrategia.",
    platforms: ["PC", "PS5"],
    releaseDate: "2024",
    tags: ["Sigilo", "Acción", "Estrategia"],
    stock: 680
  },
  {
    title: "Dragon's Realm",
    category: "MMORPG",
    price: 29.99,
    discount: 0,
    rating: 4.4,
    image: "https://images.unsplash.com/photo-1560253023-3ec5d502959f?w=800&q=80",
    description: "Únete a millones de jugadores en el MMORPG más grande del mundo.",
    platforms: ["PC"],
    releaseDate: "2024",
    tags: ["MMORPG", "Fantasía", "Multijugador"],
    stock: 9999
  },
  {
    title: "Apocalypse Survivors",
    category: "Supervivencia",
    price: 34.99,
    discount: 20,
    rating: 4.6,
    image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&q=80",
    description: "Sobrevive en un mundo post-apocalíptico lleno de peligros.",
    platforms: ["PC", "PS5", "Xbox"],
    releaseDate: "2024",
    tags: ["Supervivencia", "Horror", "Multijugador"],
    stock: 540
  },
  {
    title: "Cosmic Arena",
    category: "Battle Royale",
    price: 0,
    discount: 0,
    rating: 4.3,
    image: "https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800&q=80",
    description: "Battle royale futurista con 100 jugadores.",
    platforms: ["PC", "PS5", "Xbox", "Switch"],
    releaseDate: "2024",
    tags: ["Battle Royale", "Shooter", "Free-to-Play"],
    stock: 9999,
    isFeatured: true
  }
];

// ==========================================
// Crear juegos de ejemplo
// ==========================================
const createSampleGames = async (adminId) => {
  try {
    const gamesExist = await Game.countDocuments();

    if (gamesExist > 0) {
      console.log('⚠️  Ya existen juegos en la base de datos');
      return;
    }

    const gamesWithAdmin = sampleGames.map(game => ({
      ...game,
      createdBy: adminId
    }));

    await Game.insertMany(gamesWithAdmin);
    console.log(`✅ ${sampleGames.length} juegos de ejemplo creados`);

  } catch (error) {
    console.error('❌ Error al crear juegos:', error);
  }
};

// ==========================================
// Ejecutar seed
// ==========================================
const seed = async () => {
  try {
    console.log('🌱 Iniciando seed de base de datos...\n');

    await connectDB();

    const admin = await createAdminUser();
    
    if (admin) {
      await createSampleGames(admin._id);
    }

    console.log('\n✅ Seed completado exitosamente!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📌 CREDENCIALES DE ADMINISTRADOR:');
    console.log('   Email:', process.env.ADMIN_EMAIL || 'admin@gameverso.com');
    console.log('   Password:', process.env.ADMIN_PASSWORD || 'Admin123!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);

  } catch (error) {
    console.error('❌ Error en seed:', error);
    process.exit(1);
  }
};

// Ejecutar
seed();
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  User, AdminUser, Category, Collection, Gemstone, Metal, Purity, OptionSet,
  Product, Inventory, Banner, ContentBlock, SiteSettings, ProductVariant,
} from '../models/index.js';
import { makeSlug } from '../utils/slug.js';

const img = (id, alt) => ({ url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=85`, alt, isPrimary: true });
const productImg = (file, alt) => ({ url: `/uploads/aurelia/products/${file}`, alt, isPrimary: true });

const categories = [
  ['Rings', ['Engagement Rings', 'Solitaire Rings', 'Halo Rings', 'Eternity Bands', 'Birthstone Rings', "Men's Rings"]],
  ['Earrings', ['Studs', 'Drop Earrings', 'Hoops', 'Huggies', 'Birthstone Earrings']],
  ['Necklaces', ['Chains', 'Pendants', 'Statement Necklaces', 'Layered Necklaces']],
  ['Bracelets', ['Tennis Bracelets', 'Charm Bracelets', 'Bangles', 'Cuffs']],
  ['Engagement & Wedding', ['Engagement Rings', 'Wedding Bands', 'Bridal Sets', 'Wedding Gifts']],
  ["Men's Jewellery", ["Men's Rings", "Men's Chains", "Men's Bracelets", "Men's Studs"]],
  ['Kids Jewellery', ['Kids Birthstone', 'Initial Jewellery', 'Kids Sets']],
  ['Art Work', ['Hand-Painted Art', 'Miniature Paintings', 'Portrait Art', 'Custom Artwork']],
];

const gemstones = [
  { name: 'Diamond', color: 'Colourless', colorHex: '#E7E7E2', birthMonth: 'April', pricePerCaratMinor: 18000000, priceAdjustmentMinor: 0, type: 'natural', image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80' },
  { name: 'Emerald', color: 'Green', colorHex: '#1F7A5A', birthMonth: 'May', pricePerCaratMinor: 4200000, priceAdjustmentMinor: 600000, type: 'natural', image: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=900&q=80' },
  { name: 'Ruby', color: 'Red', colorHex: '#B11E3A', birthMonth: 'July', pricePerCaratMinor: 5600000, priceAdjustmentMinor: 800000, type: 'natural', image: 'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=900&q=80' },
  { name: 'Sapphire', color: 'Blue', colorHex: '#1F4FA3', birthMonth: 'September', pricePerCaratMinor: 3800000, priceAdjustmentMinor: 500000, type: 'natural', image: 'https://images.unsplash.com/photo-1633810542706-90e5ff7557be?auto=format&fit=crop&w=900&q=80' },
  { name: 'Amethyst', color: 'Purple', colorHex: '#7A4FA3', birthMonth: 'February', pricePerCaratMinor: 800000, priceAdjustmentMinor: 150000, type: 'natural', image: 'https://images.unsplash.com/photo-1615486511484-92e172cc4fe0?auto=format&fit=crop&w=900&q=80' },
  { name: 'Lab-Grown Diamond', color: 'Colourless', colorHex: '#DDE6EE', birthMonth: 'April', pricePerCaratMinor: 4200000, priceAdjustmentMinor: 0, type: 'lab-grown', image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80' },
];

const metals = [
  { name: 'Yellow Gold', colorHex: '#D4AF37', priceAdjustmentMinor: 0 },
  { name: 'White Gold', colorHex: '#D8D8D8', priceAdjustmentMinor: 1200000 },
  { name: 'Rose Gold', colorHex: '#E0BFB8', priceAdjustmentMinor: 800000 },
  { name: 'Sterling Silver', colorHex: '#C0C0C0', priceAdjustmentMinor: -1500000 },
];

const purities = [
  { name: '9K', multiplierBps: 8200 },
  { name: '14K', multiplierBps: 10000 },
  { name: '18K', multiplierBps: 13200 },
];

const collections = [
  { name: 'The Signature Collection', slug: 'signature', description: 'Modern heirlooms, designed in our atelier.', featured: true },
  { name: 'Personalised', slug: 'personalised', description: 'Engravings, initials and birthstones made yours.', featured: false },
  { name: 'The Art Work Edit', slug: 'chitrkari', description: 'Hand-painted artist works celebrating creativity, detail, and timeless craft.', featured: true, image: '/uploads/aurelia/products/chitrkari-01.jpeg' },
];

const optionSets = [
  { key: 'metal', label: 'Metal', isRequired: true, values: [
    { value: 'yellow-gold', label: 'Yellow Gold' }, { value: 'white-gold', label: 'White Gold', priceAdjustmentMinor: 1200000 },
    { value: 'rose-gold', label: 'Rose Gold', priceAdjustmentMinor: 800000 }, { value: 'silver', label: 'Sterling Silver', priceAdjustmentMinor: -1500000 },
  ] },
  { key: 'purity', label: 'Gold Purity', isRequired: true, values: [
    { value: '9k', label: '9K', multiplierBps: 8200 }, { value: '14k', label: '14K', multiplierBps: 10000 }, { value: '18k', label: '18K', multiplierBps: 13200 },
  ] },
  { key: 'gemstone', label: 'Gemstone', values: [
    { value: 'diamond', label: 'Diamond', priceAdjustmentMinor: 0, meta: { pricePerCaratMinor: 18000000 } },
    { value: 'emerald', label: 'Emerald', priceAdjustmentMinor: 600000, meta: { pricePerCaratMinor: 4200000 } },
    { value: 'ruby', label: 'Ruby', priceAdjustmentMinor: 800000, meta: { pricePerCaratMinor: 5600000 } },
    { value: 'sapphire', label: 'Sapphire', priceAdjustmentMinor: 500000, meta: { pricePerCaratMinor: 3800000 } },
    { value: 'amethyst', label: 'Amethyst', priceAdjustmentMinor: 150000, meta: { pricePerCaratMinor: 800000 } },
    { value: 'lab-grown-diamond', label: 'Lab-Grown Diamond', priceAdjustmentMinor: -1200000, meta: { pricePerCaratMinor: 4200000 } },
  ] },
  { key: 'shape', label: 'Gemstone Shape', values: [
    { value: 'round', label: 'Round' }, { value: 'oval', label: 'Oval', priceAdjustmentMinor: 200000 },
    { value: 'cushion', label: 'Cushion', priceAdjustmentMinor: 250000 }, { value: 'emerald-cut', label: 'Emerald Cut', priceAdjustmentMinor: 350000 },
  ] },
  { key: 'carat', label: 'Carat Weight', values: [
    { value: '0.5', label: '0.50 ct', priceAdjustmentMinor: 0 }, { value: '1', label: '1.00 ct', priceAdjustmentMinor: 3200000 },
    { value: '1.5', label: '1.50 ct', priceAdjustmentMinor: 7400000 }, { value: '2', label: '2.00 ct', priceAdjustmentMinor: 12500000 },
  ] },
  { key: 'setting', label: 'Setting', values: [
    { value: 'prong', label: 'Classic Prong' }, { value: 'bezel', label: 'Bezel', priceAdjustmentMinor: 400000 },
    { value: 'halo', label: 'Halo', priceAdjustmentMinor: 900000 }, { value: 'pave', label: 'Pavé', priceAdjustmentMinor: 1200000 },
  ] },
  { key: 'ringSize', label: 'Ring Size', values: ['4', '4.5', '5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9'].map((v) => ({ value: v, label: `US ${v}` })) },
  { key: 'diamondType', label: 'Diamond Type', values: [
    { value: 'natural', label: 'Natural' }, { value: 'lab-grown', label: 'Lab-Grown', priceAdjustmentMinor: -1800000 },
  ] },
];

const products = [
  {
    title: 'Solitaire Ring with Lab-Grown Diamond', sku: 'AU-R001', basePriceMinor: 4590000, compareAtPriceMinor: 5890000,
    image: 'solitaire-ring.jpeg', category: 'Solitaire Rings', gemstone: 'diamond',
    isFeatured: true, isNewArrival: true, isPersonalizable: true,
    options: { metal: ['yellow-gold', 'white-gold', 'rose-gold'], purity: ['9k', '14k', '18k'], gemstone: ['diamond', 'lab-grown-diamond'], shape: ['round', 'oval', 'cushion'], carat: ['0.5', '1', '1.5'], setting: ['prong', 'bezel', 'halo'], ringSize: ['4', '5', '6', '7', '8'] },
    description: 'A timeless solitaire, engineered for brilliance. Each stone is hand-selected and set by a master craftsperson.',
  },
  {
    title: 'Halo Emerald Ring', sku: 'AU-R002', basePriceMinor: 3890000, compareAtPriceMinor: 4790000,
    image: 'halo-emerald-ring.jpeg', category: 'Halo Rings', gemstone: 'emerald',
    isFeatured: true, isPersonalizable: true,
    options: { metal: ['yellow-gold', 'white-gold', 'rose-gold'], purity: ['14k', '18k'], gemstone: ['emerald', 'sapphire', 'ruby'], shape: ['oval', 'emerald-cut'], carat: ['0.5', '1'], setting: ['halo', 'pave'], ringSize: ['5', '6', '7'] },
    description: 'A luminous emerald encircled by a delicate halo of ethically sourced accent stones.',
  },
  {
    title: 'Eternity Band in Yellow Gold', sku: 'AU-R003', basePriceMinor: 2790000,
    image: 'eternity-band.jpeg', category: 'Eternity Bands', gemstone: 'diamond',
    isFeatured: true, isPersonalizable: true,
    options: { metal: ['yellow-gold', 'white-gold'], purity: ['14k', '18k'], carat: ['0.5', '1'], ringSize: ['5', '6', '7', '8'] },
    description: 'An unbroken circle of light, crafted to mark the promises that last a lifetime.',
  },
  {
    title: 'Pearl Drop Earrings', sku: 'AU-E001', basePriceMinor: 1890000, compareAtPriceMinor: 2390000,
    image: 'pearl-drop-earrings.jpeg', category: 'Drop Earrings', gemstone: 'diamond',
    isFeatured: true, isNewArrival: true,
    options: { metal: ['yellow-gold', 'white-gold', 'rose-gold'], purity: ['9k', '14k'] },
    description: 'Sculptural drops with a soft luminous finish, designed to move with you.',
  },
  {
    title: 'Birthstone Stud Earrings', sku: 'AU-E002', basePriceMinor: 1250000,
    image: 'birthstone-stud-earrings.jpeg', category: 'Studs', gemstone: 'amethyst',
    isPersonalizable: true,
    options: { metal: ['yellow-gold', 'white-gold', 'rose-gold'], purity: ['9k', '14k'], gemstone: ['amethyst', 'emerald', 'ruby', 'sapphire'], shape: ['round', 'oval'] },
    description: 'A personal talisman in miniature. Choose the stone that tells your story.',
  },
  {
    title: 'Layered Chain Necklace', sku: 'AU-N001', basePriceMinor: 2190000, compareAtPriceMinor: 2990000,
    image: 'layered-chain-necklace.jpeg', category: 'Chains', gemstone: 'diamond',
    isFeatured: true, isNewArrival: true,
    options: { metal: ['yellow-gold', 'white-gold'], purity: ['9k', '14k', '18k'] },
    description: 'Two delicate chains, one effortless statement. Wear alone or layered.',
  },
  {
    title: 'Sapphire Pendant', sku: 'AU-N002', basePriceMinor: 3450000,
    image: 'layered-chain-necklace.jpeg', category: 'Pendants', gemstone: 'sapphire',
    isPersonalizable: true,
    options: { metal: ['yellow-gold', 'white-gold', 'rose-gold'], purity: ['14k', '18k'], gemstone: ['sapphire', 'ruby', 'emerald'], shape: ['oval', 'round'], carat: ['0.5', '1'] },
    description: 'A vivid sapphire suspended from a fine chain, made for everyday elegance.',
  },
  {
    title: 'Tennis Bracelet', sku: 'AU-B001', basePriceMinor: 5290000, compareAtPriceMinor: 6490000,
    image: 'eternity-band.jpeg', category: 'Tennis Bracelets', gemstone: 'diamond',
    isFeatured: true,
    options: { metal: ['yellow-gold', 'white-gold'], purity: ['14k', '18k'], carat: ['0.5', '1'], diamondType: ['natural', 'lab-grown'] },
    description: 'A continuous line of perfectly matched stones, finished with a concealed clasp.',
  },
  {
    title: 'Personalised Initial Bracelet', sku: 'AU-B002', basePriceMinor: 1450000,
    image: 'layered-chain-necklace.jpeg', category: 'Charm Bracelets', gemstone: 'diamond',
    isPersonalizable: true, isNewArrival: true,
    options: { metal: ['yellow-gold', 'white-gold', 'rose-gold'], purity: ['9k', '14k'] },
    description: 'A delicate chain with a hand-finished initial — a gift that feels entirely their own.',
  },
  {
    title: 'Men\'s Signet Ring', sku: 'AU-M001', basePriceMinor: 3190000,
    image: 'solitaire-ring.jpeg', category: "Men's Rings", gemstone: 'diamond',
    isPersonalizable: true,
    options: { metal: ['yellow-gold', 'white-gold'], purity: ['14k', '18k'], ringSize: ['7', '8', '9', '10'] },
    description: 'A modern signet with a smooth, substantial band. Engraving available.',
  },
  {
    title: 'Kids Birthstone Necklace', sku: 'AU-K001', basePriceMinor: 990000,
    image: 'birthstone-stud-earrings.jpeg', category: 'Kids Birthstone', gemstone: 'amethyst',
    isPersonalizable: true,
    options: { metal: ['yellow-gold', 'white-gold', 'rose-gold'], purity: ['9k'], gemstone: ['amethyst', 'emerald', 'ruby', 'sapphire'] },
    description: 'A tiny treasure made for little ones, with a secure clasp and rounded edges.',
  },
  {
    title: 'Bridal Halo Set', sku: 'AU-W001', basePriceMinor: 7890000, compareAtPriceMinor: 9490000,
    image: 'halo-emerald-ring.jpeg', category: 'Bridal Sets', gemstone: 'diamond',
    isFeatured: true, isPersonalizable: true,
    options: { metal: ['yellow-gold', 'white-gold', 'rose-gold'], purity: ['14k', '18k'], gemstone: ['diamond', 'lab-grown-diamond'], shape: ['round', 'oval'], carat: ['1', '1.5'], setting: ['halo', 'pave'], ringSize: ['5', '6', '7'] },
    description: 'A coordinated ring and band set, designed to be worn together forever.',
  },
  {
    title: "Radiant Diamond Solitaire Ring", sku: "DV-R001", basePriceMinor: 4290000, compareAtPriceMinor: 5290000,
    image: "devarts-piece-01.jpeg", category: "Solitaire Rings", gemstone: "diamond",
    isFeatured: true, isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["14k", "18k"],
      gemstone: ["diamond", "lab-grown-diamond"],
      shape: ["round", "oval"],
      carat: ["0.5", "1"],
      setting: ["prong", "halo"],
      ringSize: ["5", "6", "7", "8"]
    },
    description: "A luminous solitaire with a clean, modern profile, crafted for everyday brilliance.",
  },
  {
    title: "Rose Gold Halo Ring", sku: "DV-R002", basePriceMinor: 3690000, compareAtPriceMinor: 4490000,
    image: "devarts-piece-02.jpeg", category: "Halo Rings", gemstone: "ruby",
    isFeatured: true, isPersonalizable: true,
    options: {
      metal: ["rose-gold", "yellow-gold", "white-gold"],
      purity: ["14k", "18k"],
      gemstone: ["ruby", "diamond", "sapphire"],
      shape: ["round", "oval"],
      carat: ["0.5", "1"],
      setting: ["halo", "pave"],
      ringSize: ["5", "6", "7"]
    },
    description: "A romantic halo design that frames the centre stone with a soft circle of light.",
  },
  {
    title: "Emerald Grace Ring", sku: "DV-R003", basePriceMinor: 3490000,
    image: "devarts-piece-03.jpeg", category: "Birthstone Rings", gemstone: "emerald",
    isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"],
      gemstone: ["emerald", "ruby", "sapphire"],
      shape: ["oval", "emerald-cut"],
      carat: ["0.5", "1"],
      setting: ["prong", "bezel"],
      ringSize: ["5", "6", "7", "8"]
    },
    description: "A rich emerald silhouette with refined prongs and a graceful, gift-ready finish.",
  },
  {
    title: "Eternity Diamond Band", sku: "DV-R004", basePriceMinor: 2990000, compareAtPriceMinor: 3590000,
    image: "devarts-piece-04.jpeg", category: "Eternity Bands", gemstone: "diamond",
    isFeatured: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"],
      carat: ["0.5", "1"],
      ringSize: ["5", "6", "7", "8"],
      diamondType: ["natural", "lab-grown"]
    },
    description: "An elegant eternity band designed to stack beautifully or stand alone.",
  },
  {
    title: "Classic Diamond Stud Earrings", sku: "DV-E001", basePriceMinor: 1590000, compareAtPriceMinor: 1990000,
    image: "devarts-piece-05.jpeg", category: "Studs", gemstone: "diamond",
    isFeatured: true, isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["9k", "14k", "18k"],
      gemstone: ["diamond", "lab-grown-diamond"],
      shape: ["round"],
      carat: ["0.5", "1"]
    },
    description: "Essential diamond studs with a bright, polished setting for day-to-night wear.",
  },
  {
    title: "Golden Drop Earrings", sku: "DV-E002", basePriceMinor: 1890000,
    image: "devarts-piece-06.jpeg", category: "Drop Earrings", gemstone: "diamond",
    isNewArrival: true,
    options: {
      metal: ["yellow-gold", "rose-gold"],
      purity: ["9k", "14k"]
    },
    description: "Fluid drop earrings with a warm golden glow and effortless movement.",
  },
  {
    title: "Classic Gold Hoop Earrings", sku: "DV-E003", basePriceMinor: 1390000, compareAtPriceMinor: 1690000,
    image: "devarts-piece-07.jpeg", category: "Hoops", gemstone: "diamond",
    isFeatured: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["9k", "14k"]
    },
    description: "Polished hoops with a timeless silhouette, made for everyday luxury.",
  },
  {
    title: "Petite Huggie Earrings", sku: "DV-E004", basePriceMinor: 1190000,
    image: "devarts-piece-08.jpeg", category: "Huggies", gemstone: "diamond",
    isNewArrival: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["9k", "14k"]
    },
    description: "Close-fitting huggies that add a subtle, refined sparkle.",
  },
  {
    title: "Sapphire Pendant Necklace", sku: "DV-N001", basePriceMinor: 3290000, compareAtPriceMinor: 3990000,
    image: "devarts-piece-09.jpeg", category: "Pendants", gemstone: "sapphire",
    isFeatured: true, isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["14k", "18k"],
      gemstone: ["sapphire", "ruby", "emerald"],
      shape: ["oval", "round"],
      carat: ["0.5", "1"]
    },
    description: "A vivid sapphire pendant on a fine chain, made to be worn close to the heart.",
  },
  {
    title: "Delicate Gold Chain", sku: "DV-N002", basePriceMinor: 1790000,
    image: "devarts-piece-10.jpeg", category: "Chains", gemstone: "diamond",
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["9k", "14k", "18k"]
    },
    description: "A finely crafted chain with a soft sheen, perfect for layering or solo wear.",
  },
  {
    title: "Statement Gemstone Necklace", sku: "DV-N003", basePriceMinor: 4590000, compareAtPriceMinor: 5490000,
    image: "devarts-piece-11.jpeg", category: "Statement Necklaces", gemstone: "ruby",
    isFeatured: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "rose-gold"],
      purity: ["14k", "18k"],
      gemstone: ["ruby", "emerald", "sapphire"]
    },
    description: "A bold statement piece with rich colour and handcrafted detailing.",
  },
  {
    title: "Layered Diamond Necklace", sku: "DV-N004", basePriceMinor: 2890000, compareAtPriceMinor: 3490000,
    image: "devarts-piece-12.jpeg", category: "Layered Necklaces", gemstone: "diamond",
    isFeatured: true, isNewArrival: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"]
    },
    description: "Pre-layered chains that create an effortless, luminous neckline.",
  },
  {
    title: "Tennis Diamond Bracelet", sku: "DV-B001", basePriceMinor: 4990000, compareAtPriceMinor: 5990000,
    image: "devarts-piece-13.jpeg", category: "Tennis Bracelets", gemstone: "diamond",
    isFeatured: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"],
      carat: ["0.5", "1"],
      diamondType: ["natural", "lab-grown"]
    },
    description: "A line of precisely matched stones with a secure, elegant clasp.",
  },
  {
    title: "Gold Charm Bracelet", sku: "DV-B002", basePriceMinor: 1490000,
    image: "devarts-piece-14.jpeg", category: "Charm Bracelets", gemstone: "diamond",
    isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "rose-gold", "white-gold"],
      purity: ["9k", "14k"]
    },
    description: "A delicate charm bracelet designed for personal stories and everyday wear.",
  },
  {
    title: "Sculpted Gold Bangle", sku: "DV-B003", basePriceMinor: 2390000, compareAtPriceMinor: 2890000,
    image: "devarts-piece-15.jpeg", category: "Bangles", gemstone: "diamond",
    isFeatured: true,
    options: {
      metal: ["yellow-gold", "rose-gold"],
      purity: ["14k", "18k"]
    },
    description: "A sculpted bangle with a smooth, substantial feel and polished finish.",
  },
  {
    title: "Diamond Cuff Bracelet", sku: "DV-B004", basePriceMinor: 3190000,
    image: "devarts-piece-16.jpeg", category: "Cuffs", gemstone: "diamond",
    isNewArrival: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"]
    },
    description: "A modern cuff accented with diamonds for a confident, refined look.",
  },
  {
    title: "Ruby Signature Ring", sku: "DV-R005", basePriceMinor: 3790000, compareAtPriceMinor: 4590000,
    image: "devarts-piece-17.jpeg", category: "Halo Rings", gemstone: "ruby",
    isFeatured: true, isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "rose-gold", "white-gold"],
      purity: ["14k", "18k"],
      gemstone: ["ruby", "emerald", "sapphire"],
      shape: ["oval", "round"],
      carat: ["0.5", "1", "1.5"],
      setting: ["halo", "prong"],
      ringSize: ["5", "6", "7", "8"]
    },
    description: "A signature ruby ring with a vivid centre stone and hand-finished detail.",
  },
  {
    title: "Classic Men's Band", sku: "DV-R006", basePriceMinor: 2890000,
    image: "devarts-piece-18.jpeg", category: "Men's Rings", gemstone: "diamond",
    isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"],
      ringSize: ["7", "8", "9", "10"]
    },
    description: "A confident band with clean lines and a comfortable, lasting fit.",
  },
  {
    title: "Oval Gemstone Ring", sku: "DV-R007", basePriceMinor: 3390000,
    image: "devarts-piece-19.jpeg", category: "Birthstone Rings", gemstone: "amethyst",
    isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["14k", "18k"],
      gemstone: ["amethyst", "sapphire", "ruby", "emerald"],
      shape: ["oval", "cushion"],
      carat: ["0.5", "1"],
      setting: ["prong", "bezel"],
      ringSize: ["5", "6", "7", "8"]
    },
    description: "An oval gemstone ring that brings colour and character to every gesture.",
  },
  {
    title: "Bridal Promise Ring", sku: "DV-R008", basePriceMinor: 5590000, compareAtPriceMinor: 6790000,
    image: "devarts-piece-20.jpeg", category: "Engagement Rings", gemstone: "diamond",
    isFeatured: true, isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["14k", "18k"],
      gemstone: ["diamond", "lab-grown-diamond"],
      shape: ["round", "oval"],
      carat: ["1", "1.5"],
      setting: ["prong", "halo", "pave"],
      ringSize: ["5", "6", "7"]
    },
    description: "A promise captured in light, designed for the moment you say yes.",
  },
  {
    title: "Birthstone Drop Earrings", sku: "DV-E005", basePriceMinor: 1690000,
    image: "devarts-piece-21.jpeg", category: "Birthstone Earrings", gemstone: "emerald",
    isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["9k", "14k"],
      gemstone: ["emerald", "ruby", "sapphire", "amethyst"],
      shape: ["oval", "round"]
    },
    description: "Colourful drop earrings that celebrate the stone that feels like yours.",
  },
  {
    title: "Pearl Accent Studs", sku: "DV-E006", basePriceMinor: 1290000, compareAtPriceMinor: 1590000,
    image: "devarts-piece-22.jpeg", category: "Studs", gemstone: "diamond",
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["9k", "14k"]
    },
    description: "Soft pearl-accent studs with a classic, polished presence.",
  },
  {
    title: "Contemporary Hoop Earrings", sku: "DV-E007", basePriceMinor: 1990000,
    image: "devarts-piece-23.jpeg", category: "Hoops", gemstone: "diamond",
    isFeatured: true, isNewArrival: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["14k", "18k"]
    },
    description: "Contemporary hoops with a sculptural curve and luminous finish.",
  },
  {
    title: "Diamond Drop Earrings", sku: "DV-E008", basePriceMinor: 2590000, compareAtPriceMinor: 3190000,
    image: "devarts-piece-24.jpeg", category: "Drop Earrings", gemstone: "diamond",
    isFeatured: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"],
      diamondType: ["natural", "lab-grown"]
    },
    description: "Elegant diamond drops that frame the face with gentle sparkle.",
  },
  {
    title: "Emerald Pendant Necklace", sku: "DV-N005", basePriceMinor: 3590000,
    image: "devarts-piece-25.jpeg", category: "Pendants", gemstone: "emerald",
    isFeatured: true, isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["14k", "18k"],
      gemstone: ["emerald", "sapphire", "ruby"],
      shape: ["oval", "emerald-cut"],
      carat: ["0.5", "1"]
    },
    description: "A lush emerald pendant with a timeless silhouette and fine craftsmanship.",
  },
  {
    title: "Everyday Gold Chain", sku: "DV-N006", basePriceMinor: 1490000,
    image: "devarts-piece-26.jpeg", category: "Chains", gemstone: "diamond",
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["9k", "14k"]
    },
    description: "An easy everyday chain with a smooth drape and lasting polish.",
  },
  {
    title: "Heirloom Statement Necklace", sku: "DV-N007", basePriceMinor: 5290000, compareAtPriceMinor: 6290000,
    image: "devarts-piece-27.jpeg", category: "Statement Necklaces", gemstone: "diamond",
    isFeatured: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"]
    },
    description: "A heirloom-worthy statement necklace made to anchor special occasions.",
  },
  {
    title: "Personalised Initial Pendant", sku: "DV-N008", basePriceMinor: 1690000,
    image: "devarts-piece-28.jpeg", category: "Pendants", gemstone: "diamond",
    isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold", "rose-gold"],
      purity: ["9k", "14k"]
    },
    description: "A personal initial pendant with a delicate chain and thoughtful finish.",
  },
  {
    title: "Ruby Tennis Bracelet", sku: "DV-B005", basePriceMinor: 4690000, compareAtPriceMinor: 5590000,
    image: "devarts-piece-29.jpeg", category: "Tennis Bracelets", gemstone: "ruby",
    isFeatured: true, isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"],
      gemstone: ["ruby", "sapphire", "emerald"]
    },
    description: "A vibrant tennis bracelet lined with richly coloured stones.",
  },
  {
    title: "Minimal Gold Bangle", sku: "DV-B006", basePriceMinor: 2190000,
    image: "devarts-piece-30.jpeg", category: "Bangles", gemstone: "diamond",
    options: {
      metal: ["yellow-gold", "rose-gold"],
      purity: ["14k", "18k"]
    },
    description: "A minimal bangle with clean lines and a warm, mirror finish.",
  },
  {
    title: "Signature Cuff Bracelet", sku: "DV-B007", basePriceMinor: 3490000, compareAtPriceMinor: 4190000,
    image: "devarts-piece-31.jpeg", category: "Cuffs", gemstone: "diamond",
    isFeatured: true,
    options: {
      metal: ["yellow-gold", "white-gold"],
      purity: ["14k", "18k"]
    },
    description: "A signature cuff that balances strength and softness in a single form.",
  },
  {
    title: "Everyday Charm Bracelet", sku: "DV-B008", basePriceMinor: 1590000,
    image: "devarts-piece-32.jpeg", category: "Charm Bracelets", gemstone: "diamond",
    isNewArrival: true, isPersonalizable: true,
    options: {
      metal: ["yellow-gold", "rose-gold", "white-gold"],
      purity: ["9k", "14k"]
    },
    description: "A light charm bracelet made for gifting, layering and daily wear.",
  },
  {
    title: "Art Work Royal Portrait", sku: "DV-C001", basePriceMinor: 450000,
    image: "chitrkari-01.jpeg", category: "Hand-Painted Art", gemstone: "diamond",
    isFeatured: true, isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Heritage Muse", sku: "DV-C002", basePriceMinor: 525000,
    image: "chitrkari-02.jpeg", category: "Portrait Art", gemstone: "diamond",
    isFeatured: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Golden Grace", sku: "DV-C003", basePriceMinor: 600000,
    image: "chitrkari-03.jpeg", category: "Hand-Painted Art", gemstone: "diamond",
    isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Miniature Tale", sku: "DV-C004", basePriceMinor: 675000, compareAtPriceMinor: 735000,
    image: "chitrkari-04.jpeg", category: "Miniature Paintings", gemstone: "diamond",
    isFeatured: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Divine Expression", sku: "DV-C005", basePriceMinor: 750000,
    image: "chitrkari-05.jpeg", category: "Portrait Art", gemstone: "diamond",
    isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Classic Figurine", sku: "DV-C006", basePriceMinor: 825000,
    image: "chitrkari-06.jpeg", category: "Hand-Painted Art", gemstone: "diamond",
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Floral Reverie", sku: "DV-C007", basePriceMinor: 450000,
    image: "chitrkari-07.jpeg", category: "Miniature Paintings", gemstone: "diamond",
    isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Regal Silhouette", sku: "DV-C008", basePriceMinor: 525000, compareAtPriceMinor: 585000,
    image: "chitrkari-08.jpeg", category: "Portrait Art", gemstone: "diamond",
    isFeatured: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Artisan Story", sku: "DV-C009", basePriceMinor: 600000,
    image: "chitrkari-09.jpeg", category: "Hand-Painted Art", gemstone: "diamond",
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Timeless Gaze", sku: "DV-C010", basePriceMinor: 675000,
    image: "chitrkari-10.jpeg", category: "Portrait Art", gemstone: "diamond",
    isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Courtyard Memory", sku: "DV-C011", basePriceMinor: 750000,
    image: "chitrkari-11.jpeg", category: "Miniature Paintings", gemstone: "diamond",
    isFeatured: true, isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Vibrant Spirit", sku: "DV-C012", basePriceMinor: 825000, compareAtPriceMinor: 885000,
    image: "chitrkari-12.jpeg", category: "Hand-Painted Art", gemstone: "diamond",
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Devotional Art", sku: "DV-C013", basePriceMinor: 450000,
    image: "chitrkari-13.jpeg", category: "Portrait Art", gemstone: "diamond",
    isFeatured: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Nature Motif", sku: "DV-C014", basePriceMinor: 525000,
    image: "chitrkari-14.jpeg", category: "Miniature Paintings", gemstone: "diamond",
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Elegant Persona", sku: "DV-C015", basePriceMinor: 600000,
    image: "chitrkari-15.jpeg", category: "Hand-Painted Art", gemstone: "diamond",
    isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Folk Narrative", sku: "DV-C016", basePriceMinor: 675000, compareAtPriceMinor: 735000,
    image: "chitrkari-16.jpeg", category: "Miniature Paintings", gemstone: "diamond",
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Ornate Detail", sku: "DV-C017", basePriceMinor: 750000,
    image: "chitrkari-17.jpeg", category: "Hand-Painted Art", gemstone: "diamond",
    isFeatured: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Serene Moment", sku: "DV-C018", basePriceMinor: 825000,
    image: "chitrkari-18.jpeg", category: "Portrait Art", gemstone: "diamond",
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Cultural Echo", sku: "DV-C019", basePriceMinor: 450000,
    image: "chitrkari-19.jpeg", category: "Miniature Paintings", gemstone: "diamond",
    isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Signature Portrait", sku: "DV-C020", basePriceMinor: 525000, compareAtPriceMinor: 585000,
    image: "chitrkari-20.jpeg", category: "Portrait Art", gemstone: "diamond",
    isFeatured: true, isNewArrival: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Handcrafted Legend", sku: "DV-C021", basePriceMinor: 600000,
    image: "chitrkari-21.jpeg", category: "Custom Artwork", gemstone: "diamond",
    isPersonalizable: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Bespoke Commission", sku: "DV-C022", basePriceMinor: 675000,
    image: "chitrkari-22.jpeg", category: "Custom Artwork", gemstone: "diamond",
    isFeatured: true, isPersonalizable: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
  {
    title: "Art Work Collector Piece", sku: "DV-C023", basePriceMinor: 750000,
    image: "chitrkari-23.jpeg", category: "Custom Artwork", gemstone: "diamond",
    isNewArrival: true, isPersonalizable: true,
    options: {},
    description: "An original artwork by Devartsnjewels artists, hand-painted with fine detail. Each piece carries its own character and can be cherished as a collectible or gifted as a meaningful keepsake.",
  },
];

async function upsert(model, filter, data) {
  const existing = await model.findOne(filter);
  if (existing) {
    Object.assign(existing, data);
    await existing.save();
    return existing;
  }
  return model.create({ ...filter, ...data });
}

export async function seed({ keepOpen = false } = {}) {
  await connectDB();

  const categoryIds = new Map();
  for (const [parentName, children] of categories) {
    let parent = await upsert(Category, { slug: makeSlug(parentName) }, {
      name: parentName,
      isActive: true,
      parentId: null,
      ...(parentName === 'Art Work' ? { image: '/uploads/aurelia/products/chitrkari-01.jpeg', description: 'Hand-painted artist works celebrating creativity, detail, and timeless craft.' } : {}),
    });
    categoryIds.set(parentName, parent._id);
    let order = 0;
    for (const child of children) {
      const cat = await upsert(Category, { slug: makeSlug(child) }, { name: child, isActive: true, parentId: parent._id, order: order++ });
      categoryIds.set(child, cat._id);
    }
  }

  const gemstoneIds = new Map();
  for (const gem of gemstones) {
    const doc = await upsert(Gemstone, { slug: makeSlug(gem.name) }, { ...gem, isActive: true });
    gemstoneIds.set(makeSlug(gem.name), doc._id);
  }
  const metalIds = new Map();
  for (const metal of metals) {
    const doc = await upsert(Metal, { slug: makeSlug(metal.name) }, { ...metal, isActive: true });
    metalIds.set(metal.name, doc._id);
  }
  for (const purity of purities) {
    await upsert(Purity, { slug: makeSlug(purity.name) }, { ...purity, isActive: true });
  }
  for (const set of optionSets) {
    await upsert(OptionSet, { key: set.key }, { ...set, values: set.values.map((v, index) => ({ ...v, order: index, isActive: true })) });
  }

  const collectionIdsBySlug = new Map();
  for (const col of collections) {
    const doc = await upsert(Collection, { slug: col.slug }, { ...col, isActive: true });
    collectionIdsBySlug.set(col.slug, doc._id);
  }
  const collection = collectionIdsBySlug.get('signature');

  const chitrkariCategories = new Set(['Hand-Painted Art', 'Miniature Paintings', 'Portrait Art', 'Custom Artwork']);
  for (const item of products) {
    const { image, category, gemstone, options, ...rest } = item;
    const isChitrkari = chitrkariCategories.has(category);
    const product = await upsert(Product, { sku: item.sku }, {
      ...rest,
      slug: makeSlug(item.title),
      images: [productImg(image, item.title)],
      categoryIds: [categoryIds.get(category)].filter(Boolean),
      gemstoneIds: isChitrkari ? [] : [gemstoneIds.get(gemstone)].filter(Boolean),
      metalIds: isChitrkari ? [] : [metalIds.get('Yellow Gold'), metalIds.get('White Gold')].filter(Boolean),
      collectionIds: [isChitrkari ? collectionIdsBySlug.get('chitrkari') : collection].filter(Boolean),
      occasion: isChitrkari ? ['Gift', 'Everyday'] : ['Everyday', 'Gift', 'Wedding'].slice(0, item.isFeatured ? 3 : 2),
      customization: isChitrkari
        ? { enabled: false, options: {}, allowEngraving: false, engravingPriceMinor: 0 }
        : { enabled: true, options, allowEngraving: true, engravingPriceMinor: 250000 },
      seo: { title: item.title, description: item.description },
      isActive: true,
      leadTimeDays: isChitrkari ? 10 : 7,
    });
    const inventory = await Inventory.findOne({ productId: product._id, warehouse: 'main' });
    if (!inventory) {
      const variant = await ProductVariant.findOne({ productId: product._id });
      await Inventory.create({ productId: product._id, variantId: variant?._id || new mongoose.Types.ObjectId(), quantity: 25, lowStockThreshold: 5 });
    }
  }

  const adminEmail = 'admin@aurelia.test';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({ name: 'Store Admin', email: adminEmail, passwordHash: await bcrypt.hash('Admin@12345', 12), role: 'superadmin', isActive: true });
  }
  await upsert(AdminUser, { userId: admin._id }, { role: 'superadmin', permissions: ['*'], isActive: true });

  await upsert(SiteSettings, { key: 'site' }, {
    storeName: 'Devartsnjewels', currency: 'INR', codEnabled: true,
    onlinePaymentEnabled: false, announcement: 'Complimentary insured shipping on orders above ₹15,000',
  });

  for (const banner of [
    { eyebrow: 'Celebrated Craft', title: 'Crafted to be recognised', subtitle: 'Hand-finished fine jewellery for moments worth celebrating.', ctaLabel: 'Explore the collection', ctaHref: '/collection/signature', image: '/uploads/aurelia/banners/hero.jpeg', placement: 'hero', order: 1 },
    { eyebrow: 'Birthstone Edit', title: 'A stone that speaks for you', subtitle: 'Twelve months. Twelve stories. Discover yours.', ctaLabel: 'Shop birthstones', ctaHref: '/shop?gemstone=emerald', image: img('photo-1599643478518-a784e5dc4c8f', 'Birthstone jewellery').url, placement: 'hero', order: 2 },
    { eyebrow: 'Craftsmanship', title: 'Made by hand, made to last', subtitle: 'Every piece passes through fourteen pairs of expert hands.', ctaLabel: 'Our story', ctaHref: '/about', image: img('photo-1611652022419-a9419f74343d', 'Crafted necklace').url, placement: 'hero', order: 3 },
  ]) {
    await upsert(Banner, { placement: banner.placement, order: banner.order }, banner);
  }

  for (const page of [
    { key: 'home-story', title: 'Our craft', blocks: { heading: 'Fourteen hands. One perfect piece.', body: 'From the first sketch to the final polish, our atelier combines traditional handcraft with precise modern finishing.', image: img('photo-1535632066927-ab7c9ab60908', 'Jewellery crafting') } },
    { key: 'testimonials', title: 'Testimonials', blocks: { items: [
      { name: 'Ananya R.', quote: 'The attention to detail was extraordinary. My ring feels like it was made only for me.', location: 'Mumbai' },
      { name: 'Meera S.', quote: 'I chose the stone, the setting and the engraving. The result was more beautiful than I imagined.', location: 'Bengaluru' },
      { name: 'Rohan K.', quote: 'Discreet, premium and genuinely personal. The whole experience felt considered.', location: 'Delhi' },
    ] } },
    { key: 'faq', title: 'Frequently asked questions', blocks: { items: [
      { q: 'How long does delivery take?', a: 'Ready-to-ship pieces dispatch in 2–4 business days. Made-to-order pieces take 10–15 business days.' },
      { q: 'Can I return a personalised piece?', a: 'Personalised pieces can be returned only if they arrive damaged or incorrect. Please contact our concierge.' },
      { q: 'Do you provide certification?', a: 'Yes, all diamonds and gemstones over 0.30 ct are accompanied by an independent laboratory certificate.' },
    ] } },
    { key: 'about', title: 'Our story', blocks: { heading: 'Quiet luxury, thoughtfully made', body: 'Devartsnjewels was founded on a simple belief: fine jewellery should feel personal, not mass-produced.' } },
  ]) {
    await upsert(ContentBlock, { key: page.key }, page);
  }

  console.log(`[seed] complete: ${await Product.countDocuments()} products, ${await Category.countDocuments()} categories`);
  if (!keepOpen) await disconnectDB();
}

if (process.argv[1]?.endsWith('seed.js')) {
  seed().catch((err) => { console.error(err); process.exit(1); });
}

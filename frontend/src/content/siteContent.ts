/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║           DAYCARE WEBSITE TEMPLATE — SITE CONTENT           ║
 * ╠══════════════════════════════════════════════════════════════╣
 * ║  This is the ONE FILE you edit to customize the website.    ║
 * ║  Replace every value marked with  ← CHANGE THIS            ║
 * ║  All user-facing text, images, hours, and links live here.  ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

export const SITE = {
  name:      'Sunshine Child Development Center',          // ← CHANGE THIS
  shortName: 'Sunshine CDC',                               // ← CHANGE THIS
  tagline:   'Where Every Child Shines',                   // ← CHANGE THIS
  description:
    'A loving child development center offering superior childcare for infants, toddlers, and preschoolers.',

  contact: {
    phone:   '(555) 555-5555',                             // ← CHANGE THIS
    email:   'info@yourdaycare.com',                       // ← CHANGE THIS
    address: {
      street:  '123 Sunshine Lane',                        // ← CHANGE THIS
      city:    'Your City',                                // ← CHANGE THIS
      state:   'IN',                                       // ← CHANGE THIS
      zip:     '46000',                                    // ← CHANGE THIS
      display: '123 Sunshine Lane, Your City, IN 46000',  // ← CHANGE THIS
    },
  },

  hours: {
    days:    'Monday – Friday',
    open:    '7:00 AM',                                    // ← CHANGE THIS
    close:   '6:00 PM',                                    // ← CHANGE THIS
    display: 'Monday – Friday  |  7:00 AM – 6:00 PM',     // ← CHANGE THIS
  },

  social: {
    facebook:  '',    // ← Add URL or leave blank
    instagram: '',    // ← Add URL or leave blank
  },

  procare: {
    // Remove this block if the client does not use Procare
    url:   'https://schools.procareconnect.com/login',
    label: 'Parent Portal (Procare)',
  },
} as const

// ─── Hero section ─────────────────────────────────────────────────────────────
export const HERO = {
  headline:    'Where Every Child is Known,\nLoved, and Inspired',  // ← CHANGE THIS
  subheadline:
    'Sunshine Child Development Center provides nurturing, quality care\nfor infants, toddlers, and preschoolers in Your City.',
  cta1: { label: 'Schedule a Tour', href: '#contact' },
  cta2: { label: 'View Programs',   href: '#programs' },
  trustLine:
    'Proudly serving families in Your City and surrounding communities.',  // ← CHANGE THIS
}

// ─── Statement / Intro ────────────────────────────────────────────────────────
export const STATEMENT = {
  headline: 'A Sacred Trust',
  body:
    'We know your children are your most treasured possession. We consider caring for and assisting you in the development of your children as a sacred trust. We serve the families of our surrounding communities by offering superior childcare and development in a warm, welcoming environment.',
}

// ─── Mission ──────────────────────────────────────────────────────────────────
export const MISSION = {
  headline: 'Our Mission & Vision',
  quote:
    '"To nurture the heart, soul, and mind of every child — supporting families and staff in growth and excellence."',  // ← CHANGE THIS
  pillars: [
    {
      icon:  'heart',
      title: 'Nurturing Hearts',
      body:  'Every child is welcomed with warmth, compassion, and the care they deserve from their earliest days.',
    },
    {
      icon:  'book-open',
      title: 'Growing Minds',
      body:  'Age-appropriate, play-based learning experiences that build curiosity, creativity, and foundational skills.',
    },
    {
      icon:  'users',
      title: 'Strengthening Families',
      body:  "We partner with parents to support each child's unique journey, keeping communication open and caring.",
    },
    {
      icon:  'globe',
      title: 'Inclusive Community',
      body:  'We celebrate diversity and create an environment that reflects the beautiful variety of our community.',
    },
  ],
}

// ─── Programs ─────────────────────────────────────────────────────────────────
export const PROGRAMS = {
  headline:    'Our Programs',
  subheadline: 'Developmentally appropriate care and education for every stage.',
  items: [
    {
      id:          'infant',
      title:       'Infant Care',
      ageRange:    '6 weeks – 12 months',   // ← CHANGE THIS
      description:
        'Our nurturing infant program provides a safe, loving environment where the youngest learners receive individualized attention, sensory exploration, and consistent routines.',
      features:    ['Low caregiver-to-infant ratios', 'Consistent daily routines', 'Sensory play and exploration', 'Regular parent communication'],
      icon:        '🌱',
      available:   true,
    },
    {
      id:          'toddler',
      title:       'Toddler Program',
      ageRange:    '12 months – 3 years',   // ← CHANGE THIS
      description:
        'Toddlers are natural explorers! Our classrooms encourage language development, independence, social-emotional growth, and hands-on discovery.',
      features:    ['Language-rich environment', 'Motor skill development', 'Social-emotional learning', 'Creative arts and music'],
      icon:        '🌼',
      available:   true,
    },
    {
      id:          'preschool',
      title:       'Preschool (3-Year-Olds)',
      ageRange:    '3 years',               // ← CHANGE THIS
      description:
        'Our preschool class builds the foundational academic and social skills children need — preparing them for kindergarten and beyond.',
      features:    ['Pre-literacy and numeracy', 'Values integration', 'STEM exploration', 'Circle time and group activities'],
      icon:        '⭐',
      available:   true,
    },
    {
      id:          'prek',
      title:       'Pre-K Program',
      ageRange:    '4–5 years',             // ← CHANGE THIS
      description:
        'Our Pre-K program builds kindergarten readiness through structured learning, creative play, and character development.',
      features:    ['Kindergarten readiness', 'Early literacy', 'Problem-solving skills', 'Character development'],
      icon:        '🎓',
      available:   false,  // ← Set true if the client offers this program
    },
  ],
  enrollmentNote:
    'We currently have openings! Contact us to schedule a personal tour.',  // ← CHANGE THIS
}

// ─── Why Choose Us / Features ─────────────────────────────────────────────────
export const FEATURES = [
  {
    icon:  'shield-check',
    title: 'Safe & Secure',
    body:  "Secure facility with attentive staff ensuring every child's safety throughout the day.",
  },
  {
    icon:  'heart-handshake',
    title: 'Caring Teachers',
    body:  'Passionate educators who treat every child as an individual and love what they do.',
  },
  {
    icon:  'play-circle',
    title: 'Learning Through Play',
    body:  'Research-based, play-driven curriculum that makes learning joyful and effective.',
  },
  {
    icon:  'map-pin',
    title: 'Convenient Location',
    body:  'Conveniently located for families in Your City and surrounding areas.',  // ← CHANGE THIS
  },
  {
    icon:  'book-open',
    title: 'Strong Foundation',
    body:  'Core values and character woven naturally into daily life alongside academics.',
  },
  {
    icon:  'globe-2',
    title: 'Welcoming Community',
    body:  'An inclusive environment that celebrates diversity and teaches children to respect others.',
  },
]

// ─── Enrollment ───────────────────────────────────────────────────────────────
export const ENROLLMENT = {
  headline:    'Join Our Family',                          // ← CHANGE THIS
  subheadline: "We're so glad you're considering us for your child's early learning journey.",
  steps: [
    {
      step:  '1',
      title: 'Schedule a Tour',
      body:  'Call or email us to arrange a personal tour. Meet our staff, see our classrooms, and ask all your questions.',
    },
    {
      step:  '2',
      title: 'Complete an Application',
      body:  'Download and complete the Enrollment Packet for the current school year.',
    },
    {
      step:  '3',
      title: 'Review Fees & Calendar',
      body:  "Review the Schedule of Fees and School Calendar to plan your child's start.",
    },
    {
      step:  '4',
      title: 'Welcome to Our Family!',
      body:  "Once enrolled, we'll guide you and your child through a smooth, warm transition into our program.",
    },
  ],
  documents: [
    // ← Replace '#' with hosted PDF URLs, or remove items to hide the section
    { label: 'Enrollment Packet 2025–2026', href: '#' },
    { label: 'Schedule of Fees 2025–2026',  href: '#' },
    { label: 'School Calendar 2025–2026',   href: '#' },
  ],
  cta: {
    label: 'Contact Us to Schedule a Tour',
    href:  '#contact',
  },
}

// ─── Gallery ──────────────────────────────────────────────────────────────────
// HOW TO ADD REAL PHOTOS:
//   1. Drop client photos into:  frontend/public/images/
//   2. Replace placeholder src values below with: '/images/your-photo.jpg'
//   3. Update the alt text for each photo
//   4. Add or remove items — the gallery grid fills automatically
export const GALLERY = {
  headline:    'Life at Our Center',                       // ← CHANGE THIS
  subheadline: 'A glimpse into the joy, learning, and community that happens every day.',
  images: [
    { src: 'https://placehold.co/800x600/FFD700/333333?text=Photo+1',  alt: 'Children enjoying activities at our center' },
    { src: 'https://placehold.co/800x600/90EE90/333333?text=Photo+2',  alt: 'Classroom learning time' },
    { src: 'https://placehold.co/800x600/ADD8E6/333333?text=Photo+3',  alt: 'Creative play and exploration' },
    { src: 'https://placehold.co/800x600/FFB6C1/333333?text=Photo+4',  alt: 'Outdoor activities' },
    { src: 'https://placehold.co/800x600/DDA0DD/333333?text=Photo+5',  alt: 'Art and crafts time' },
    { src: 'https://placehold.co/800x600/F0E68C/333333?text=Photo+6',  alt: 'Story time with teachers' },
    { src: 'https://placehold.co/800x600/98FB98/333333?text=Photo+7',  alt: 'Children playing together' },
    { src: 'https://placehold.co/800x600/87CEEB/333333?text=Photo+8',  alt: 'Learning through play' },
    { src: 'https://placehold.co/800x600/FFDAB9/333333?text=Photo+9',  alt: 'Toddler program activities' },
    { src: 'https://placehold.co/800x600/E6E6FA/333333?text=Photo+10', alt: 'Preschool classroom' },
    { src: 'https://placehold.co/800x600/FFA07A/333333?text=Photo+11', alt: 'Happy children at our center' },
    { src: 'https://placehold.co/800x600/20B2AA/FFFFFF?text=Photo+12', alt: 'Children exploring and discovering' },
  ],
}

// ─── About ────────────────────────────────────────────────────────────────────
export const ABOUT = {
  headline: 'About Us',                                    // ← CHANGE THIS
  intro:
    'Sunshine Child Development Center was founded on the belief that every child deserves to be seen, known, and loved. Located in Your City, we are proud to serve families from across the area.',  // ← CHANGE THIS
  philosophy: {
    headline: 'Our Philosophy',
    body:
      'We believe that the earliest years of life are the most formative — a time when habits of heart and mind are shaped for a lifetime. Our approach blends loving, attentive care with developmentally rich learning experiences. We meet each child where they are, celebrating their individuality while building a strong foundation for school and life.',  // ← CHANGE THIS
  },
  whyUs: {
    headline: 'Why Families Choose Us',
    points: [
      'A warm, family-like atmosphere where every child is genuinely known and loved',
      "Experienced, caring staff dedicated to each child's growth and well-being",
      'A welcoming environment that celebrates all families',
      'Superior childcare and early education tailored to each developmental stage',
      'Open communication and true partnership with parents',
      'Convenient location serving Your City and surrounding areas',  // ← CHANGE THIS
    ],
  },
  teamNote:
    "Our team of dedicated educators brings passion, training, and love to work every single day. We'd love for you to come meet us on a personal tour.",
}

// ─── Contact ──────────────────────────────────────────────────────────────────
export const CONTACT = {
  headline:    'Get in Touch',
  subheadline:
    "We'd love to hear from you. Whether you're ready to enroll or just have questions, reach out — we're here to help.",
  // ← Replace with the client's Google Maps URL for their address
  mapPlaceholder:
    'https://www.google.com/maps/search/?api=1&query=123+Sunshine+Lane+Your+City+IN+46000',
}

export const NAV_LINKS = [
  { label: 'Home',       href: '/#home' },
  { label: 'About',      href: '/about' },
  { label: 'Programs',   href: '/programs' },
  { label: 'Gallery',    href: '/gallery' },
  { label: 'Enrollment', href: '/enrollment' },
  { label: 'Contact',    href: '/#contact' },
]

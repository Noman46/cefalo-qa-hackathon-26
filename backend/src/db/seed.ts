import type Database from 'better-sqlite3';

type ActivityInput = {
  name: string;
  description?: string;
  location?: string;
  time: string;
  duration: number;
  category: string;
  notes?: string;
};

function nowIso(): string {
  return new Date().toISOString();
}

function insertTrip(
  db: Database.Database,
  data: {
    name: string;
    description: string;
    startDate: string;
    endDate: string;
  },
): number {
  const ts = nowIso();
  const result = db
    .prepare(
      `INSERT INTO trips (name, description, start_date, end_date, created_at, updated_at)
       VALUES (@name, @description, @startDate, @endDate, @createdAt, @updatedAt)`,
    )
    .run({ ...data, createdAt: ts, updatedAt: ts });
  return Number(result.lastInsertRowid);
}

function insertDestination(
  db: Database.Database,
  data: {
    tripId: number;
    city: string;
    country: string;
    startDate: string;
    endDate: string;
  },
): number {
  const ts = nowIso();
  const result = db
    .prepare(
      `INSERT INTO destinations
         (trip_id, city, country, start_date, end_date, created_at, updated_at)
       VALUES
         (@tripId, @city, @country, @startDate, @endDate, @createdAt, @updatedAt)`,
    )
    .run({ ...data, createdAt: ts, updatedAt: ts });
  return Number(result.lastInsertRowid);
}

function insertDay(
  db: Database.Database,
  data: {
    tripId: number;
    destinationId: number | null;
    date: string;
    dayNumber: number;
    title: string;
  },
): number {
  const result = db
    .prepare(
      `INSERT INTO days (trip_id, destination_id, date, day_number, title)
       VALUES (@tripId, @destinationId, @date, @dayNumber, @title)`,
    )
    .run(data);
  return Number(result.lastInsertRowid);
}

function insertActivities(
  db: Database.Database,
  dayId: number,
  destinationId: number | null,
  activities: ActivityInput[],
): void {
  const ts = nowIso();
  const stmt = db.prepare(
    `INSERT INTO activities
       (day_id, destination_id, name, description, location, time, duration,
        category, notes, position, created_at, updated_at)
     VALUES
       (@dayId, @destinationId, @name, @description, @location, @time, @duration,
        @category, @notes, @position, @createdAt, @updatedAt)`,
  );

  activities.forEach((activity, position) => {
    stmt.run({
      dayId,
      destinationId,
      name: activity.name,
      description: activity.description ?? '',
      location: activity.location ?? '',
      time: activity.time,
      duration: activity.duration,
      category: activity.category,
      notes: activity.notes ?? '',
      position,
      createdAt: ts,
      updatedAt: ts,
    });
  });
}

function seedEuropeanSummerTrip(db: Database.Database): void {
  const tripId = insertTrip(db, {
    name: 'European Summer Trip',
    description:
      'Two weeks exploring Northern and Central Europe — fjords, canals, castles, and cafés.',
    startDate: '2026-07-05',
    endDate: '2026-07-18',
  });

  const osloId = insertDestination(db, {
    tripId,
    city: 'Oslo',
    country: 'Norway',
    startDate: '2026-07-05',
    endDate: '2026-07-08',
  });
  const copenhagenId = insertDestination(db, {
    tripId,
    city: 'Copenhagen',
    country: 'Denmark',
    startDate: '2026-07-08',
    endDate: '2026-07-11',
  });
  const pragueId = insertDestination(db, {
    tripId,
    city: 'Prague',
    country: 'Czech Republic',
    startDate: '2026-07-11',
    endDate: '2026-07-15',
  });
  const viennaId = insertDestination(db, {
    tripId,
    city: 'Vienna',
    country: 'Austria',
    startDate: '2026-07-15',
    endDate: '2026-07-18',
  });

  // Oslo days
  let dayId = insertDay(db, {
    tripId,
    destinationId: osloId,
    date: '2026-07-05',
    dayNumber: 1,
    title: 'Arrival in Oslo',
  });
  insertActivities(db, dayId, osloId, [
    {
      name: 'Check in at hotel',
      description: 'Drop bags and freshen up after the flight.',
      location: 'Sentrum, Oslo',
      time: '14:00',
      duration: 60,
      category: 'lodging',
    },
    {
      name: 'Walk around the city center',
      description: 'Stroll Karl Johans gate and soak in first impressions.',
      location: 'Karl Johans gate',
      time: '15:30',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Visit the Opera House',
      description: 'Walk on the sloping roof for harbor views.',
      location: 'Oslo Opera House',
      time: '17:30',
      duration: 75,
      category: 'culture',
    },
    {
      name: 'Dinner by the waterfront',
      description: 'Seafood dinner near Aker Brygge.',
      location: 'Aker Brygge',
      time: '19:30',
      duration: 120,
      category: 'food',
      notes: 'Reservation recommended on weekends.',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: osloId,
    date: '2026-07-06',
    dayNumber: 2,
    title: 'Museums & fjord',
  });
  insertActivities(db, dayId, osloId, [
    {
      name: 'Viking Ship Museum',
      description: 'See the famous Oseberg and Gokstad ships.',
      location: 'Bygdøy',
      time: '09:30',
      duration: 120,
      category: 'museum',
    },
    {
      name: 'Munch Museum',
      description: 'Explore Edvard Munch’s collection including The Scream.',
      location: 'Bjørvika',
      time: '13:00',
      duration: 150,
      category: 'museum',
    },
    {
      name: 'Coffee in Grünerløkka',
      description: 'Hip neighborhood cafés and independent shops.',
      location: 'Grünerløkka',
      time: '16:00',
      duration: 90,
      category: 'food',
    },
    {
      name: 'Fjord Tour',
      description: 'Afternoon boat cruise on the Oslofjord.',
      location: 'Oslo Harbor',
      time: '18:00',
      duration: 120,
      category: 'tour',
      notes: 'Bring a light jacket — it can be windy on deck.',
    },
    {
      name: 'Evening walk at Akershus Fortress',
      description: 'Sunset views from the medieval fortress walls.',
      location: 'Akershus Fortress',
      time: '20:30',
      duration: 60,
      category: 'sightseeing',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: osloId,
    date: '2026-07-07',
    dayNumber: 3,
    title: 'Oslo free day',
  });
  insertActivities(db, dayId, osloId, [
    {
      name: 'Frogner Park & Vigeland sculptures',
      description: 'Wander among Gustav Vigeland’s monumental sculptures.',
      location: 'Frogner Park',
      time: '10:00',
      duration: 120,
      category: 'sightseeing',
    },
    {
      name: 'Holmenkollen ski jump viewpoint',
      description: 'Take the metro up for panoramic city views.',
      location: 'Holmenkollen',
      time: '13:30',
      duration: 150,
      category: 'sightseeing',
    },
    {
      name: 'Shopping at Paleet',
      description: 'Browse shops along the main street.',
      location: 'Paleet, Oslo',
      time: '17:00',
      duration: 90,
      category: 'shopping',
    },
    {
      name: 'Pack for Copenhagen',
      description: 'Prepare bags for tomorrow’s train departure.',
      location: 'Hotel',
      time: '20:00',
      duration: 45,
      category: 'logistics',
    },
  ]);

  // Copenhagen days
  dayId = insertDay(db, {
    tripId,
    destinationId: copenhagenId,
    date: '2026-07-08',
    dayNumber: 4,
    title: 'Arrive Copenhagen',
  });
  insertActivities(db, dayId, copenhagenId, [
    {
      name: 'Train to Copenhagen',
      description: 'Morning departure from Oslo Central Station.',
      location: 'Oslo S → København H',
      time: '08:00',
      duration: 480,
      category: 'transport',
    },
    {
      name: 'Nyhavn',
      description: 'Colorful canal houses and harbor atmosphere.',
      location: 'Nyhavn',
      time: '17:00',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Dinner in Nyhavn',
      description: 'Try open-faced smørrebrød by the canal.',
      location: 'Nyhavn',
      time: '19:00',
      duration: 120,
      category: 'food',
    },
    {
      name: 'Evening stroll to Amalienborg',
      description: 'Walk past the royal palace complex.',
      location: 'Amalienborg Palace',
      time: '21:00',
      duration: 45,
      category: 'sightseeing',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: copenhagenId,
    date: '2026-07-09',
    dayNumber: 5,
    title: 'Classic Copenhagen',
  });
  insertActivities(db, dayId, copenhagenId, [
    {
      name: 'Tivoli Gardens',
      description: 'Historic amusement park in the city center.',
      location: 'Tivoli Gardens',
      time: '10:00',
      duration: 180,
      category: 'entertainment',
      notes: 'Buy tickets online to skip the queue.',
    },
    {
      name: 'Lunch at Torvehallerne',
      description: 'Food hall with Danish specialties and fresh produce.',
      location: 'Torvehallerne',
      time: '13:30',
      duration: 75,
      category: 'food',
    },
    {
      name: 'Rosenborg Castle',
      description: 'See the crown jewels and royal collections.',
      location: 'Rosenborg Castle',
      time: '15:00',
      duration: 120,
      category: 'culture',
    },
    {
      name: 'Boat canal tour',
      description: 'See the city from the waterways.',
      location: 'Gammel Strand',
      time: '17:30',
      duration: 60,
      category: 'tour',
    },
    {
      name: 'Dinner in Vesterbro',
      description: 'Explore the Meatpacking District restaurants.',
      location: 'Kødbyen',
      time: '19:30',
      duration: 120,
      category: 'food',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: copenhagenId,
    date: '2026-07-10',
    dayNumber: 6,
    title: 'Neighborhoods & departure prep',
  });
  insertActivities(db, dayId, copenhagenId, [
    {
      name: 'The Little Mermaid',
      description: 'Quick photo stop at the iconic statue.',
      location: 'Langelinie',
      time: '09:30',
      duration: 30,
      category: 'sightseeing',
    },
    {
      name: 'Explore Christiania',
      description: 'Walk through the free town’s colorful streets.',
      location: 'Freetown Christiania',
      time: '11:00',
      duration: 120,
      category: 'sightseeing',
      notes: 'Photography rules apply in some areas.',
    },
    {
      name: 'Coffee in Nørrebro',
      description: 'Specialty coffee and vintage shops.',
      location: 'Nørrebro',
      time: '14:00',
      duration: 90,
      category: 'food',
    },
    {
      name: 'Design shopping on Strøget',
      description: 'Browse Danish design stores on the pedestrian street.',
      location: 'Strøget',
      time: '16:00',
      duration: 90,
      category: 'shopping',
    },
  ]);

  // Prague days
  dayId = insertDay(db, {
    tripId,
    destinationId: pragueId,
    date: '2026-07-11',
    dayNumber: 7,
    title: 'Arrive Prague',
  });
  insertActivities(db, dayId, pragueId, [
    {
      name: 'Flight to Prague',
      description: 'Afternoon flight from Copenhagen.',
      location: 'CPH → PRG',
      time: '11:00',
      duration: 240,
      category: 'transport',
    },
    {
      name: 'Charles Bridge',
      description: 'Walk the historic bridge at golden hour.',
      location: 'Charles Bridge',
      time: '18:00',
      duration: 60,
      category: 'sightseeing',
    },
    {
      name: 'Dinner in Malá Strana',
      description: 'Traditional Czech cuisine below the castle.',
      location: 'Malá Strana',
      time: '19:30',
      duration: 120,
      category: 'food',
      notes: 'Try svíčková or goulash.',
    },
    {
      name: 'Old Town Square evening',
      description: 'Astronomical Clock and lively square atmosphere.',
      location: 'Old Town Square',
      time: '21:30',
      duration: 60,
      category: 'sightseeing',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: pragueId,
    date: '2026-07-12',
    dayNumber: 8,
    title: 'Castle district',
  });
  insertActivities(db, dayId, pragueId, [
    {
      name: 'Prague Castle',
      description: 'Tour St. Vitus Cathedral and castle courtyards.',
      location: 'Prague Castle',
      time: '09:00',
      duration: 180,
      category: 'culture',
      notes: 'Arrive early to avoid crowds.',
    },
    {
      name: 'Golden Lane',
      description: 'Tiny colorful houses within the castle complex.',
      location: 'Zlatá ulička',
      time: '12:30',
      duration: 45,
      category: 'sightseeing',
    },
    {
      name: 'Lunch with castle views',
      description: 'Café terrace overlooking the city.',
      location: 'Hradčany',
      time: '13:30',
      duration: 75,
      category: 'food',
    },
    {
      name: 'Petrín Hill walk',
      description: 'Gardens and lookout tower above the city.',
      location: 'Petřín',
      time: '15:30',
      duration: 120,
      category: 'sightseeing',
    },
    {
      name: 'Vltava river cruise',
      description: 'Relaxed evening cruise with city lights.',
      location: 'Vltava River',
      time: '19:00',
      duration: 90,
      category: 'tour',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: pragueId,
    date: '2026-07-13',
    dayNumber: 9,
    title: 'Jewish Quarter & markets',
  });
  insertActivities(db, dayId, pragueId, [
    {
      name: 'Jewish Quarter tour',
      description: 'Synagogues and the Old Jewish Cemetery.',
      location: 'Josefov',
      time: '10:00',
      duration: 150,
      category: 'culture',
    },
    {
      name: 'Lunch at Havelská Market',
      description: 'Street food and souvenirs at the open market.',
      location: 'Havelské tržiště',
      time: '13:00',
      duration: 60,
      category: 'food',
    },
    {
      name: 'National Museum exterior & Wenceslas Square',
      description: 'Walk the main boulevard and museum steps.',
      location: 'Wenceslas Square',
      time: '14:30',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Trdelník & coffee break',
      description: 'Sweet pastry snack near the Old Town.',
      location: 'Old Town',
      time: '16:30',
      duration: 45,
      category: 'food',
    },
    {
      name: 'Evening jazz club',
      description: 'Live jazz in a cellar venue.',
      location: 'Old Town',
      time: '20:00',
      duration: 120,
      category: 'entertainment',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: pragueId,
    date: '2026-07-14',
    dayNumber: 10,
    title: 'Prague free morning',
  });
  insertActivities(db, dayId, pragueId, [
    {
      name: 'Vyšehrad fortress',
      description: 'Quiet park, basilica, and river views.',
      location: 'Vyšehrad',
      time: '09:30',
      duration: 120,
      category: 'sightseeing',
    },
    {
      name: 'Lunch in Vinohrady',
      description: 'Residential district with great cafés.',
      location: 'Vinohrady',
      time: '12:30',
      duration: 90,
      category: 'food',
    },
    {
      name: 'Pack and rest',
      description: 'Prepare for tomorrow’s train to Vienna.',
      location: 'Hotel',
      time: '16:00',
      duration: 60,
      category: 'logistics',
    },
  ]);

  // Vienna days
  dayId = insertDay(db, {
    tripId,
    destinationId: viennaId,
    date: '2026-07-15',
    dayNumber: 11,
    title: 'Arrive Vienna',
  });
  insertActivities(db, dayId, viennaId, [
    {
      name: 'Train to Vienna',
      description: 'RailJet from Prague to Wien Hbf.',
      location: 'Praha hl.n. → Wien Hbf',
      time: '09:00',
      duration: 240,
      category: 'transport',
    },
    {
      name: 'St. Stephen’s Cathedral',
      description: 'Visit the cathedral and climb the south tower if time allows.',
      location: 'Stephansdom',
      time: '15:00',
      duration: 90,
      category: 'culture',
    },
    {
      name: 'Coffee and cake at a classic café',
      description: 'Apfelstrudel and melange at a traditional Viennese café.',
      location: 'Café Central',
      time: '17:00',
      duration: 75,
      category: 'food',
    },
    {
      name: 'Evening walk on the Ringstrasse',
      description: 'Pass grand buildings along the ring road.',
      location: 'Ringstrasse',
      time: '19:00',
      duration: 60,
      category: 'sightseeing',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: viennaId,
    date: '2026-07-16',
    dayNumber: 12,
    title: 'Imperial Vienna',
  });
  insertActivities(db, dayId, viennaId, [
    {
      name: 'Schönbrunn Palace',
      description: 'Tour the imperial apartments and gardens.',
      location: 'Schönbrunn Palace',
      time: '09:00',
      duration: 180,
      category: 'culture',
      notes: 'Book timed-entry tickets ahead.',
    },
    {
      name: 'Schönbrunn gardens & Gloriette',
      description: 'Walk the formal gardens up to the Gloriette viewpoint.',
      location: 'Schönbrunn Gardens',
      time: '12:30',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Naschmarkt lunch',
      description: 'International food stalls at Vienna’s famous market.',
      location: 'Naschmarkt',
      time: '14:30',
      duration: 90,
      category: 'food',
    },
    {
      name: 'Belvedere Palace',
      description: 'See Klimt’s The Kiss and Baroque gardens.',
      location: 'Belvedere',
      time: '16:30',
      duration: 120,
      category: 'museum',
    },
    {
      name: 'Dinner near Karlsplatz',
      description: 'Relaxed dinner after a long museum day.',
      location: 'Karlsplatz',
      time: '19:30',
      duration: 120,
      category: 'food',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: viennaId,
    date: '2026-07-17',
    dayNumber: 13,
    title: 'Museums & music',
  });
  insertActivities(db, dayId, viennaId, [
    {
      name: 'Hofburg Palace complex',
      description: 'Imperial treasury and Spanish Riding School area.',
      location: 'Hofburg',
      time: '10:00',
      duration: 150,
      category: 'culture',
    },
    {
      name: 'Lunch near MuseumsQuartier',
      description: 'Casual lunch before afternoon museums.',
      location: 'MuseumsQuartier',
      time: '13:00',
      duration: 60,
      category: 'food',
    },
    {
      name: 'Kunsthistorisches Museum',
      description: 'Old Masters and antiquities under the famous cupola.',
      location: 'Kunsthistorisches Museum',
      time: '14:30',
      duration: 150,
      category: 'museum',
    },
    {
      name: 'Prater Ferris wheel',
      description: 'Classic giant Ferris wheel ride at the Prater.',
      location: 'Wiener Prater',
      time: '18:00',
      duration: 60,
      category: 'entertainment',
    },
    {
      name: 'Farewell dinner',
      description: 'Celebrate the end of the European trip.',
      location: 'Innere Stadt',
      time: '20:00',
      duration: 120,
      category: 'food',
    },
  ]);
}

function seedJapanAdventure(db: Database.Database): void {
  const tripId = insertTrip(db, {
    name: 'Japan Adventure',
    description:
      'Tokyo neon, Kyoto temples, and Osaka street food across ten days in Japan.',
    startDate: '2026-09-10',
    endDate: '2026-09-20',
  });

  const tokyoId = insertDestination(db, {
    tripId,
    city: 'Tokyo',
    country: 'Japan',
    startDate: '2026-09-10',
    endDate: '2026-09-14',
  });
  const kyotoId = insertDestination(db, {
    tripId,
    city: 'Kyoto',
    country: 'Japan',
    startDate: '2026-09-14',
    endDate: '2026-09-17',
  });
  const osakaId = insertDestination(db, {
    tripId,
    city: 'Osaka',
    country: 'Japan',
    startDate: '2026-09-17',
    endDate: '2026-09-20',
  });

  let dayId = insertDay(db, {
    tripId,
    destinationId: tokyoId,
    date: '2026-09-10',
    dayNumber: 1,
    title: 'Arrive Tokyo',
  });
  insertActivities(db, dayId, tokyoId, [
    {
      name: 'Airport transfer to Shinjuku',
      description: 'Narita Express or Limousine Bus to the hotel.',
      location: 'NRT → Shinjuku',
      time: '15:00',
      duration: 120,
      category: 'transport',
    },
    {
      name: 'Explore Shinjuku',
      description: 'Orientation walk through neon streets and department stores.',
      location: 'Shinjuku',
      time: '18:00',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Ramen dinner',
      description: 'First bowl of Tokyo ramen.',
      location: 'Shinjuku',
      time: '20:00',
      duration: 60,
      category: 'food',
    },
    {
      name: 'Omoide Yokocho',
      description: 'Narrow alley of tiny yakitori bars.',
      location: 'Omoide Yokocho',
      time: '21:30',
      duration: 60,
      category: 'food',
      notes: 'Cash is handy in smaller spots.',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: tokyoId,
    date: '2026-09-11',
    dayNumber: 2,
    title: 'Classic Tokyo',
  });
  insertActivities(db, dayId, tokyoId, [
    {
      name: 'Meiji Shrine',
      description: 'Peaceful shrine forest near Harajuku.',
      location: 'Meiji Jingu',
      time: '09:00',
      duration: 90,
      category: 'culture',
    },
    {
      name: 'Harajuku & Takeshita Street',
      description: 'Youth fashion, crepes, and people-watching.',
      location: 'Harajuku',
      time: '11:00',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Lunch in Shibuya',
      description: 'Casual lunch before crossing the famous scramble.',
      location: 'Shibuya',
      time: '13:00',
      duration: 60,
      category: 'food',
    },
    {
      name: 'Shibuya Crossing & Hachiko',
      description: 'Iconic scramble crossing and statue.',
      location: 'Shibuya',
      time: '14:30',
      duration: 45,
      category: 'sightseeing',
    },
    {
      name: 'TeamLab Planets',
      description: 'Immersive digital art museum (barefoot rooms).',
      location: 'Toyosu',
      time: '16:30',
      duration: 150,
      category: 'museum',
      notes: 'Timed tickets required; wear shorts you can roll up.',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: tokyoId,
    date: '2026-09-12',
    dayNumber: 3,
    title: 'Asakusa & Akihabara',
  });
  insertActivities(db, dayId, tokyoId, [
    {
      name: 'Senso-ji Temple',
      description: 'Tokyo’s oldest temple and Nakamise shopping street.',
      location: 'Asakusa',
      time: '09:00',
      duration: 120,
      category: 'culture',
    },
    {
      name: 'Sumida River walk',
      description: 'Views of Tokyo Skytree from the riverbank.',
      location: 'Sumida River',
      time: '11:30',
      duration: 60,
      category: 'sightseeing',
    },
    {
      name: 'Tempura lunch',
      description: 'Crispy tempura set near Asakusa.',
      location: 'Asakusa',
      time: '12:45',
      duration: 75,
      category: 'food',
    },
    {
      name: 'Akihabara electronics & anime',
      description: 'Gadget stores, arcades, and character shops.',
      location: 'Akihabara',
      time: '15:00',
      duration: 150,
      category: 'shopping',
    },
    {
      name: 'Izakaya dinner in Ginza',
      description: 'Small plates and Japanese beer.',
      location: 'Ginza',
      time: '19:00',
      duration: 120,
      category: 'food',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: tokyoId,
    date: '2026-09-13',
    dayNumber: 4,
    title: 'Day trip & departure prep',
  });
  insertActivities(db, dayId, tokyoId, [
    {
      name: 'Tsukiji Outer Market',
      description: 'Fresh seafood breakfast and street snacks.',
      location: 'Tsukiji Outer Market',
      time: '08:00',
      duration: 120,
      category: 'food',
    },
    {
      name: 'Imperial Palace East Gardens',
      description: 'Moats, walls, and quiet gardens.',
      location: 'Imperial Palace',
      time: '11:00',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Team shopping in Shibuya Scramble Square',
      description: 'Views from the rooftop observatory.',
      location: 'Shibuya Scramble Square',
      time: '14:00',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Pack for Kyoto',
      description: 'Reserve seats on tomorrow’s shinkansen.',
      location: 'Hotel',
      time: '18:00',
      duration: 45,
      category: 'logistics',
      notes: 'Use JR Pass or buy reserved tickets.',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: kyotoId,
    date: '2026-09-14',
    dayNumber: 5,
    title: 'Arrive Kyoto',
  });
  insertActivities(db, dayId, kyotoId, [
    {
      name: 'Shinkansen to Kyoto',
      description: 'Nozomi or Hikari bullet train from Tokyo.',
      location: 'Tokyo → Kyoto',
      time: '09:00',
      duration: 150,
      category: 'transport',
    },
    {
      name: 'Fushimi Inari Shrine',
      description: 'Thousands of vermilion torii gates.',
      location: 'Fushimi Inari',
      time: '13:00',
      duration: 150,
      category: 'culture',
      notes: 'Go mid-afternoon; still busy but magical.',
    },
    {
      name: 'Gion district stroll',
      description: 'Historic streets and possible geisha sightings.',
      location: 'Gion',
      time: '17:00',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Kaiseki-style dinner',
      description: 'Multi-course Kyoto cuisine.',
      location: 'Gion / Pontocho',
      time: '19:00',
      duration: 120,
      category: 'food',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: kyotoId,
    date: '2026-09-15',
    dayNumber: 6,
    title: 'Temples & bamboo',
  });
  insertActivities(db, dayId, kyotoId, [
    {
      name: 'Arashiyama Bamboo Grove',
      description: 'Early walk through the bamboo forest.',
      location: 'Arashiyama',
      time: '08:00',
      duration: 60,
      category: 'sightseeing',
      notes: 'Arrive early for fewer crowds.',
    },
    {
      name: 'Tenryu-ji Temple',
      description: 'Zen temple and landscape garden.',
      location: 'Arashiyama',
      time: '09:30',
      duration: 90,
      category: 'culture',
    },
    {
      name: 'Tofu lunch in Arashiyama',
      description: 'Local yudofu set meal.',
      location: 'Arashiyama',
      time: '12:00',
      duration: 75,
      category: 'food',
    },
    {
      name: 'Kinkaku-ji (Golden Pavilion)',
      description: 'Famous gold-leaf Zen temple.',
      location: 'Kinkaku-ji',
      time: '14:30',
      duration: 90,
      category: 'culture',
    },
    {
      name: 'Nishiki Market',
      description: 'Kyoto’s kitchen — snacks and pickles.',
      location: 'Nishiki Market',
      time: '17:00',
      duration: 90,
      category: 'food',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: kyotoId,
    date: '2026-09-16',
    dayNumber: 7,
    title: 'Philosophers & tea',
  });
  insertActivities(db, dayId, kyotoId, [
    {
      name: 'Philosopher’s Path',
      description: 'Canal-side walk lined with cherry trees (and cafés).',
      location: 'Philosopher’s Path',
      time: '09:30',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Ginkaku-ji (Silver Pavilion)',
      description: 'Zen temple at the north end of the path.',
      location: 'Ginkaku-ji',
      time: '11:30',
      duration: 75,
      category: 'culture',
    },
    {
      name: 'Tea ceremony experience',
      description: 'Matcha and sweets in a traditional setting.',
      location: 'Central Kyoto',
      time: '14:00',
      duration: 90,
      category: 'culture',
    },
    {
      name: 'Kiyomizu-dera',
      description: 'Hillside temple with wooden stage views.',
      location: 'Kiyomizu-dera',
      time: '16:30',
      duration: 120,
      category: 'culture',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: osakaId,
    date: '2026-09-17',
    dayNumber: 8,
    title: 'Arrive Osaka',
  });
  insertActivities(db, dayId, osakaId, [
    {
      name: 'Train to Osaka',
      description: 'Short JR ride from Kyoto to Osaka.',
      location: 'Kyoto → Osaka',
      time: '10:00',
      duration: 60,
      category: 'transport',
    },
    {
      name: 'Osaka Castle',
      description: 'Castle keep, museum, and park grounds.',
      location: 'Osaka Castle',
      time: '12:00',
      duration: 150,
      category: 'culture',
    },
    {
      name: 'Dotonbori evening',
      description: 'Neon signs, canal, and street food paradise.',
      location: 'Dotonbori',
      time: '17:30',
      duration: 180,
      category: 'food',
      notes: 'Try takoyaki and okonomiyaki.',
    },
    {
      name: 'Ferris wheel or canal boat',
      description: 'Optional night views over the district.',
      location: 'Dotonbori',
      time: '21:00',
      duration: 45,
      category: 'entertainment',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: osakaId,
    date: '2026-09-18',
    dayNumber: 9,
    title: 'Food & neighborhoods',
  });
  insertActivities(db, dayId, osakaId, [
    {
      name: 'Kuromon Market',
      description: 'Fresh seafood and local snacks for late breakfast.',
      location: 'Kuromon Market',
      time: '09:30',
      duration: 90,
      category: 'food',
    },
    {
      name: 'Shinsaibashi shopping',
      description: 'Covered shopping arcade and department stores.',
      location: 'Shinsaibashi',
      time: '11:30',
      duration: 120,
      category: 'shopping',
    },
    {
      name: 'Okonomiyaki lunch',
      description: 'Osaka-style savory pancake cooked at the table.',
      location: 'Central Osaka',
      time: '14:00',
      duration: 75,
      category: 'food',
    },
    {
      name: 'Umeda Sky Building',
      description: 'Floating garden observatory views.',
      location: 'Umeda',
      time: '16:00',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Shinsekai & Kushikatsu',
      description: 'Retro neighborhood and deep-fried skewers.',
      location: 'Shinsekai',
      time: '19:00',
      duration: 120,
      category: 'food',
      notes: 'No double-dipping in the shared sauce!',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: osakaId,
    date: '2026-09-19',
    dayNumber: 10,
    title: 'Departure day',
  });
  insertActivities(db, dayId, osakaId, [
    {
      name: 'Morning stroll in Namba Parks',
      description: 'Easy walk and last souvenir shopping.',
      location: 'Namba Parks',
      time: '09:00',
      duration: 90,
      category: 'shopping',
    },
    {
      name: 'Final takoyaki snack',
      description: 'One more octopus ball before leaving.',
      location: 'Dotonbori',
      time: '11:00',
      duration: 30,
      category: 'food',
    },
    {
      name: 'Airport transfer',
      description: 'Train or limousine bus to Kansai Airport.',
      location: 'Osaka → KIX',
      time: '13:00',
      duration: 120,
      category: 'transport',
    },
  ]);
}

function seedWeekendInCopenhagen(db: Database.Database): void {
  const tripId = insertTrip(db, {
    name: 'Weekend in Copenhagen',
    description:
      'A short city break focused on canals, design, and great food.',
    startDate: '2026-10-09',
    endDate: '2026-10-11',
  });

  const copenhagenId = insertDestination(db, {
    tripId,
    city: 'Copenhagen',
    country: 'Denmark',
    startDate: '2026-10-09',
    endDate: '2026-10-11',
  });

  let dayId = insertDay(db, {
    tripId,
    destinationId: copenhagenId,
    date: '2026-10-09',
    dayNumber: 1,
    title: 'Friday arrival',
  });
  insertActivities(db, dayId, copenhagenId, [
    {
      name: 'Check in near Indre By',
      description: 'Settle into a central hotel.',
      location: 'Indre By',
      time: '15:00',
      duration: 45,
      category: 'lodging',
    },
    {
      name: 'Nyhavn sunset',
      description: 'Canal photos and a drink by the water.',
      location: 'Nyhavn',
      time: '17:00',
      duration: 90,
      category: 'sightseeing',
    },
    {
      name: 'Dinner at a neighborhood bistro',
      description: 'New Nordic-inspired small plates.',
      location: 'Indre By',
      time: '19:30',
      duration: 120,
      category: 'food',
    },
    {
      name: 'Night walk to Kongens Nytorv',
      description: 'Quiet square and theater lights.',
      location: 'Kongens Nytorv',
      time: '21:30',
      duration: 30,
      category: 'sightseeing',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: copenhagenId,
    date: '2026-10-10',
    dayNumber: 2,
    title: 'Saturday highlights',
  });
  insertActivities(db, dayId, copenhagenId, [
    {
      name: 'Breakfast at Torvehallerne',
      description: 'Coffee and pastry at the food halls.',
      location: 'Torvehallerne',
      time: '09:00',
      duration: 60,
      category: 'food',
    },
    {
      name: 'Rosenborg Castle & King’s Garden',
      description: 'Crown jewels and autumn park walk.',
      location: 'Rosenborg Castle',
      time: '10:30',
      duration: 120,
      category: 'culture',
    },
    {
      name: 'Designmuseum Danmark',
      description: 'Danish design history and exhibitions.',
      location: 'Designmuseum Danmark',
      time: '13:30',
      duration: 90,
      category: 'museum',
    },
    {
      name: 'Tivoli Gardens',
      description: 'Rides, gardens, and evening lights.',
      location: 'Tivoli Gardens',
      time: '16:00',
      duration: 180,
      category: 'entertainment',
    },
    {
      name: 'Dinner in Vesterbro',
      description: 'Casual dinner in the Meatpacking District.',
      location: 'Kødbyen',
      time: '20:00',
      duration: 120,
      category: 'food',
    },
  ]);

  dayId = insertDay(db, {
    tripId,
    destinationId: copenhagenId,
    date: '2026-10-11',
    dayNumber: 3,
    title: 'Sunday departure',
  });
  insertActivities(db, dayId, copenhagenId, [
    {
      name: 'Morning canal walk',
      description: 'Relaxed walk along Christianshavn canals.',
      location: 'Christianshavn',
      time: '09:00',
      duration: 75,
      category: 'sightseeing',
    },
    {
      name: 'Brunch near Paper Island',
      description: 'Weekend brunch with harbor views.',
      location: 'Paper Island area',
      time: '10:30',
      duration: 90,
      category: 'food',
    },
    {
      name: 'Last-minute design shopping',
      description: 'Pick up a Danish design souvenir.',
      location: 'Strøget / Illums Bolighus',
      time: '12:30',
      duration: 60,
      category: 'shopping',
    },
    {
      name: 'Airport transfer',
      description: 'Metro or taxi to CPH Airport.',
      location: 'City → CPH',
      time: '14:30',
      duration: 60,
      category: 'transport',
    },
  ]);
}

/**
 * Inserts demo trips when the database has no trips yet.
 * Safe to call on every startup — skips seeding if data already exists.
 */
export function seedIfEmpty(db: Database.Database): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM trips').get() as {
    count: number;
  };

  if (row.count > 0) {
    console.log(`Seed skipped: ${row.count} trip(s) already present`);
    return;
  }

  const seedAll = db.transaction(() => {
    seedEuropeanSummerTrip(db);
    seedJapanAdventure(db);
    seedWeekendInCopenhagen(db);
  });

  seedAll();

  const counts = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM trips) AS trips,
         (SELECT COUNT(*) FROM destinations) AS destinations,
         (SELECT COUNT(*) FROM days) AS days,
         (SELECT COUNT(*) FROM activities) AS activities`,
    )
    .get() as {
    trips: number;
    destinations: number;
    days: number;
    activities: number;
  };

  console.log(
    `Seeded database: ${counts.trips} trips, ${counts.destinations} destinations, ${counts.days} days, ${counts.activities} activities`,
  );
}

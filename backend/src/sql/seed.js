import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  ADMIN_EMAIL = 'admin@careplushospital.com',
  ADMIN_PASSWORD = 'ChangeMe@12345',
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const DEPARTMENTS = [
  {
    name: 'Cardiology',
    slug: 'cardiology',
    description: 'Comprehensive heart care including ECG, echocardiography, angioplasty, and preventive cardiology.',
    floor: '2nd Floor',
    extension: '201',
    icon: 'HeartPulse',
  },
  {
    name: 'Orthopedics',
    slug: 'orthopedics',
    description: 'Joint replacement, sports injury management, fracture care, and spine rehabilitation.',
    floor: '3rd Floor',
    extension: '301',
    icon: 'Bone',
  },
  {
    name: 'Pediatrics',
    slug: 'pediatrics',
    description: 'Dedicated care for newborns, children, and adolescents including vaccinations and growth monitoring.',
    floor: '1st Floor',
    extension: '101',
    icon: 'Baby',
  },
  {
    name: 'Neurology',
    slug: 'neurology',
    description: 'Diagnosis and management of stroke, epilepsy, migraine, and neurodegenerative disorders.',
    floor: '4th Floor',
    extension: '401',
    icon: 'Brain',
  },
  {
    name: 'Dermatology',
    slug: 'dermatology',
    description: 'Clinical skin, hair, and nail treatments including allergy testing and dermatologic procedures.',
    floor: '1st Floor',
    extension: '112',
    icon: 'Sparkles',
  },
  {
    name: 'General Medicine',
    slug: 'general-medicine',
    description: 'Primary care, diabetes, hypertension, fever clinics, and preventive adult health checkups.',
    floor: 'Ground Floor',
    extension: '001',
    icon: 'Stethoscope',
  },
];

const DOCTORS = [
  { name: 'Dr. Ramesh Rao', dept: 'cardiology', spec: 'Interventional Cardiologist', qual: 'MD, DM (Cardiology)', exp: 16, fee: 800, langs: ['English', 'Telugu', 'Hindi'] },
  { name: 'Dr. Ananya Sharma', dept: 'cardiology', spec: 'Clinical Cardiologist', qual: 'MD, DNB (Cardiology)', exp: 11, fee: 700, langs: ['English', 'Hindi'] },
  { name: 'Dr. Kiran Reddy', dept: 'cardiology', spec: 'Pediatric Cardiologist', qual: 'MD, DM (Cardiology)', exp: 9, fee: 750, langs: ['English', 'Telugu'] },

  { name: 'Dr. Vikram Nair', dept: 'orthopedics', spec: 'Joint Replacement Surgeon', qual: 'MS (Ortho), Fellowship (UK)', exp: 15, fee: 750, langs: ['English', 'Hindi'] },
  { name: 'Dr. Srinivas Murthy', dept: 'orthopedics', spec: 'Sports Injury Specialist', qual: 'MS (Orthopedics)', exp: 10, fee: 650, langs: ['English', 'Telugu'] },
  { name: 'Dr. Pooja Desai', dept: 'orthopedics', spec: 'Spine Specialist', qual: 'MS (Ortho), FNB', exp: 8, fee: 700, langs: ['English', 'Hindi'] },

  { name: 'Dr. Lakshmi Devi', dept: 'pediatrics', spec: 'Senior Pediatrician', qual: 'MD (Pediatrics)', exp: 14, fee: 550, langs: ['English', 'Telugu', 'Hindi'] },
  { name: 'Dr. Arjun Mehta', dept: 'pediatrics', spec: 'Neonatologist', qual: 'MD, DM (Neonatology)', exp: 9, fee: 650, langs: ['English', 'Hindi'] },

  { name: 'Dr. Sudha Kulkarni', dept: 'neurology', spec: 'Senior Neurologist', qual: 'MD, DM (Neurology)', exp: 18, fee: 900, langs: ['English', 'Hindi'] },
  { name: 'Dr. Manoj Kumar', dept: 'neurology', spec: 'Stroke Specialist', qual: 'MD, DM (Neurology)', exp: 12, fee: 850, langs: ['English', 'Telugu', 'Hindi'] },

  { name: 'Dr. Meera Iyer', dept: 'dermatology', spec: 'Consultant Dermatologist', qual: 'MD (Dermatology)', exp: 10, fee: 600, langs: ['English', 'Hindi'] },
  { name: 'Dr. Kavitha Rao', dept: 'dermatology', spec: 'Clinical Dermatologist', qual: 'MD (DVL)', exp: 7, fee: 550, langs: ['English', 'Telugu'] },

  { name: 'Dr. Rajesh Gupta', dept: 'general-medicine', spec: 'Senior Physician', qual: 'MD (Internal Medicine)', exp: 20, fee: 500, langs: ['English', 'Hindi'] },
  { name: 'Dr. Harish Babu', dept: 'general-medicine', spec: 'Diabetologist & Physician', qual: 'MD (General Medicine)', exp: 13, fee: 550, langs: ['English', 'Telugu', 'Hindi'] },
  { name: 'Dr. Neha Verma', dept: 'general-medicine', spec: 'General Physician', qual: 'MBBS, DNB (Medicine)', exp: 6, fee: 450, langs: ['English', 'Hindi'] },
];

const FAQS = [
  { cat: 'Timings', q: 'What are the OPD consultation timings?', a: 'OPD consultations run Monday to Saturday from 9:00 AM to 6:00 PM IST. Emergency services are open 24/7.' },
  { cat: 'Emergency', q: 'Does CarePlus have a 24/7 emergency department?', a: 'Yes, our Emergency & Trauma department operates 24/7 with ambulances, ICU backup, and on-call specialists. For emergencies call 108 or 112.' },
  { cat: 'Appointments', q: 'How can I book an appointment?', a: 'You can book an appointment online through the Book Appointment page or using our AI chat assistant after verifying your phone number with OTP.' },
  { cat: 'Appointments', q: 'Can I reschedule or cancel my appointment?', a: 'Yes. Go to My Appointments and Complaints, verify your phone number, and select Reschedule or Cancel for any upcoming appointment.' },
  { cat: 'Appointments', q: 'How early should I arrive for my appointment?', a: 'Please arrive 15 minutes before your scheduled slot time for registration and vitals check.' },
  { cat: 'Documents', q: 'What documents should I bring for my visit?', a: 'Please bring a valid government photo ID, previous medical records or prescriptions, and your insurance card if using cashless insurance.' },
  { cat: 'Billing', q: 'What payment methods are accepted?', a: 'We accept cash, UPI, debit cards, credit cards, and major health insurance TPA cashless plans.' },
  { cat: 'Insurance', q: 'Do you accept cashless health insurance?', a: 'Yes, CarePlus supports cashless hospitalization with major insurance providers and TPAs. Please visit the Insurance Desk on the Ground Floor for pre-authorization.' },
  { cat: 'Lab', q: 'What are the laboratory and diagnostics timings?', a: 'Blood sample collection is open from 7:00 AM to 7:00 PM daily. X-Ray, CT, and MRI services operate 24/7 for emergencies and 8:00 AM to 8:00 PM for OPD.' },
  { cat: 'Lab', q: 'When will I get my lab test reports?', a: 'Most routine blood test reports are available within 4 to 6 hours. Specialized tests may take 24 to 48 hours.' },
  { cat: 'Pharmacy', q: 'Is there a 24/7 pharmacy inside the hospital?', a: 'Yes, our in-house pharmacy on the Ground Floor is open 24 hours a day, 7 days a week.' },
  { cat: 'Facilities', q: 'Is parking available at the hospital?', a: 'Yes, free two-wheeler and four-wheeler parking is available in Basement 1 and Basement 2 for patients and visitors.' },
  { cat: 'Facilities', q: 'Are wheelchairs available for senior citizens?', a: 'Yes, complimentary wheelchair assistance is available at the main entrance and emergency gate.' },
  { cat: 'Visiting', q: 'What are the inpatient visiting hours?', a: 'Visiting hours are 11:00 AM to 1:00 PM and 5:00 PM to 7:00 PM daily. Only two visitors are allowed per patient at a time.' },
  { cat: 'Languages', q: 'Which languages does the AI assistant support?', a: 'CareConnect AI supports English, Telugu, and Hindi. You can choose your language or simply type in your preferred language.' },
  { cat: 'Location', q: 'Where is CarePlus Multispeciality Hospital located?', a: 'CarePlus Multispeciality Hospital is located at 12-4-88 Health Avenue, Banjara Hills, Hyderabad, Telangana 500034.' },
  { cat: 'Contact', q: 'How can I contact the hospital reception?', a: 'You can reach our 24/7 reception desk at +91 40 2345 6789 or email care@careplushospital.com.' },
  { cat: 'Complaints', q: 'How do I file a complaint or share feedback?', a: 'You can submit a complaint through our AI assistant or view status updates under My Appointments and Complaints after phone verification.' },
  { cat: 'Pediatrics', q: 'Do you provide childhood vaccination services?', a: 'Yes, our Pediatrics department on the 1st Floor offers all routine and optional childhood immunizations Monday through Saturday.' },
  { cat: 'Cardiology', q: 'Are preventive heart checkup packages available?', a: 'Yes, CarePlus offers Basic and Comprehensive Heart Health Packages including ECG, Lipid Profile, 2D Echo, and Cardiologist consultation.' },
];

function getKolkataDateString(offsetDays = 0) {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000 + offsetDays * 86400000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function getDayOfWeek(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

async function ensureAuthAndStaffUser({ businessId, fullName, email, password, role }) {
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 10);

  const { error } = await supabase.from('users').upsert(
    {
      business_id: businessId,
      full_name: fullName,
      email: normalizedEmail,
      password_hash: passwordHash,
      role,
      is_active: true,
    },
    { onConflict: 'email' }
  );
  if (error) throw error;
}

async function seed() {
  console.log('Starting CareConnect AI seed...');

  // 1. Business
  const { data: business, error: bizErr } = await supabase
    .from('businesses')
    .upsert(
      {
        name: 'CarePlus Multispeciality Hospital',
        slug: 'careplus-multispeciality-hospital',
        phone: '+91 40 2345 6789',
        email: 'care@careplushospital.com',
        address: '12-4-88 Health Avenue, Banjara Hills',
        city: 'Hyderabad',
        timezone: 'Asia/Kolkata',
        emergency_number: '108 / 112',
      },
      { onConflict: 'slug' }
    )
    .select()
    .single();
  if (bizErr) throw bizErr;

  // 2. Admin User (Supabase Auth + public.users)
  await ensureAuthAndStaffUser({
    businessId: business.id,
    fullName: 'Hospital Administrator',
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: 'admin',
  });

  // Also seed one default staff user for testing
  await ensureAuthAndStaffUser({
    businessId: business.id,
    fullName: 'Priya Frontdesk',
    email: 'staff@careplushospital.com',
    password: 'Staff@12345',
    role: 'staff',
  });

  // 3. Departments
  const deptMap = {};
  for (const d of DEPARTMENTS) {
    const { data, error } = await supabase
      .from('departments')
      .upsert({ ...d, business_id: business.id }, { onConflict: 'business_id,slug' })
      .select()
      .single();
    if (error) throw error;
    deptMap[d.slug] = data.id;
  }

  // 4. Doctors
  const doctorRows = [];
  const { data: existingDoctors } = await supabase
    .from('doctors')
    .select('id, full_name')
    .eq('business_id', business.id);
  const existingDocMap = new Map((existingDoctors || []).map((d) => [d.full_name, d.id]));

  for (const doc of DOCTORS) {
    if (existingDocMap.has(doc.name)) {
      doctorRows.push({ id: existingDocMap.get(doc.name), full_name: doc.name });
      continue;
    }
    const { data, error } = await supabase
      .from('doctors')
      .insert({
        business_id: business.id,
        department_id: deptMap[doc.dept],
        full_name: doc.name,
        specialization: doc.spec,
        qualification: doc.qual,
        experience_years: doc.exp,
        consultation_fee: doc.fee,
        languages: doc.langs,
        bio: `${doc.name} is a ${doc.spec.toLowerCase()} with ${doc.exp} years of experience at CarePlus Multispeciality Hospital.`,
      })
      .select('id, full_name')
      .single();
    if (error) throw error;
    doctorRows.push(data);
  }

  // 5. Doctor availability (Mon-Sat, 09:00-13:00 and 14:00-17:00)
  const { count: availCount } = await supabase
    .from('doctor_availability')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', business.id);

  if (!availCount) {
    const availInserts = [];
    for (const doc of doctorRows) {
      for (const day of [1, 2, 3, 4, 5, 6]) {
        availInserts.push({
          business_id: business.id,
          doctor_id: doc.id,
          day_of_week: day,
          start_time: '09:00:00',
          end_time: '12:00:00',
          slot_duration_minutes: 30,
        });
        availInserts.push({
          business_id: business.id,
          doctor_id: doc.id,
          day_of_week: day,
          start_time: '14:00:00',
          end_time: '17:00:00',
          slot_duration_minutes: 30,
        });
      }
    }
    const { error } = await supabase.from('doctor_availability').insert(availInserts);
    if (error) throw error;
  }

  // 6. Appointment slots for the next 14 days
  const timeWindows = [
    ['09:00:00', '09:30:00'],
    ['09:30:00', '10:00:00'],
    ['10:00:00', '10:30:00'],
    ['10:30:00', '11:00:00'],
    ['11:00:00', '11:30:00'],
    ['11:30:00', '12:00:00'],
    ['14:00:00', '14:30:00'],
    ['14:30:00', '15:00:00'],
    ['15:00:00', '15:30:00'],
    ['15:30:00', '16:00:00'],
    ['16:00:00', '16:30:00'],
    ['16:30:00', '17:00:00'],
  ];

  const slotInserts = [];
  for (let offset = 0; offset < 14; offset++) {
    const dateStr = getKolkataDateString(offset);
    if (getDayOfWeek(dateStr) === 0) continue; // Closed Sundays for OPD
    for (const doc of doctorRows) {
      for (const [start_time, end_time] of timeWindows) {
        slotInserts.push({
          business_id: business.id,
          doctor_id: doc.id,
          slot_date: dateStr,
          start_time,
          end_time,
          is_available: true,
        });
      }
    }
  }
  for (let i = 0; i < slotInserts.length; i += 500) {
    const chunk = slotInserts.slice(i, i + 500);
    const { error } = await supabase
      .from('appointment_slots')
      .upsert(chunk, { onConflict: 'doctor_id,slot_date,start_time', ignoreDuplicates: true });
    if (error) throw error;
  }

  // 7. Knowledge Base (20 FAQs)
  const { count: faqCount } = await supabase
    .from('knowledge_base')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', business.id);

  if (!faqCount) {
    const { error } = await supabase.from('knowledge_base').insert(
      FAQS.map((f) => ({
        business_id: business.id,
        category: f.cat,
        question: f.q,
        answer: f.a,
        tags: [f.cat.toLowerCase()],
      }))
    );
    if (error) throw error;
  }

  // 8. Sample patients, appointments, complaints, feedback
  const { count: apptCount } = await supabase
    .from('appointments')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', business.id);

  if (!apptCount) {
    const { data: p1 } = await supabase
      .from('patients')
      .upsert(
        { business_id: business.id, full_name: 'Suresh Reddy', phone: '9876543210', preferred_language: 'te' },
        { onConflict: 'business_id,phone' }
      )
      .select()
      .single();

    const { data: p2 } = await supabase
      .from('patients')
      .upsert(
        { business_id: business.id, full_name: 'Aarti Verma', phone: '9876543211', preferred_language: 'hi' },
        { onConflict: 'business_id,phone' }
      )
      .select()
      .single();

    const tomorrow = getKolkataDateString(1);
    const { data: openSlots } = await supabase
      .from('appointment_slots')
      .select('id, doctor_id')
      .eq('business_id', business.id)
      .gte('slot_date', tomorrow)
      .eq('is_available', true)
      .limit(2);

    if (openSlots && openSlots.length >= 2) {
      const { data: a1 } = await supabase
        .from('appointments')
        .insert({
          business_id: business.id,
          booking_ref: 'CP-DEMO101',
          patient_id: p1.id,
          department_id: deptMap['cardiology'],
          doctor_id: openSlots[0].doctor_id,
          slot_id: openSlots[0].id,
          reason: 'Routine heart checkup',
          status: 'Confirmed',
          source: 'website',
        })
        .select()
        .single();

      await supabase.from('appointment_slots').update({ is_available: false }).eq('id', openSlots[0].id);

      await supabase.from('appointments').insert({
        business_id: business.id,
        booking_ref: 'CP-DEMO102',
        patient_id: p2.id,
        department_id: deptMap['orthopedics'],
        doctor_id: openSlots[1].doctor_id,
        slot_id: openSlots[1].id,
        reason: 'Knee pain consultation',
        status: 'Booked',
        source: 'ai_chat',
      });

      await supabase.from('appointment_slots').update({ is_available: false }).eq('id', openSlots[1].id);

      await supabase.from('feedback').insert([
        {
          business_id: business.id,
          patient_id: p1.id,
          appointment_id: a1?.id || null,
          rating: 5,
          comment: 'Very smooth booking experience and helpful staff!',
        },
        {
          business_id: business.id,
          patient_id: p2.id,
          rating: 4,
          comment: 'Quick answers in Hindi from the AI assistant.',
        },
      ]);
    }

    await supabase.from('complaints').insert([
      {
        business_id: business.id,
        complaint_ref: 'CMP-DEMO01',
        patient_id: p1.id,
        department_id: deptMap['general-medicine'],
        subject: 'Long waiting time at pharmacy',
        description: 'Waited 30 minutes at the ground floor pharmacy counter during evening hours.',
        category: 'Wait Time',
        priority: 'Medium',
        frustration_level: 'Moderate',
        status: 'Open',
      },
      {
        business_id: business.id,
        complaint_ref: 'CMP-DEMO02',
        patient_id: p2.id,
        department_id: deptMap['orthopedics'],
        subject: 'Billing receipt clarification',
        description: 'Need an itemized copy of the consultation receipt for insurance claim.',
        category: 'Billing',
        priority: 'Low',
        frustration_level: 'Low',
        status: 'In Progress',
      },
    ]);
  }

  console.log('Seed completed successfully.');
  console.log(`Business ID: ${business.id}`);
  console.log(`Admin login: ${ADMIN_EMAIL}`);
  console.log(`Staff login: staff@careplushospital.com / Staff@12345`);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

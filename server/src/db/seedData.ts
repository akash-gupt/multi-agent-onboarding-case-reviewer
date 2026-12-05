import { CasePacket } from '../domain/types.js';

export type SeedCase = {
  id: string;
  title: string;
  personaKey: string;
  packet: CasePacket;
};

export const seedCases: SeedCase[] = [
  {
    id: 'case-clean-retail',
    title: 'Clean retail — Ava Patel',
    personaKey: 'clean_retail',
    packet: {
      customerProfile: {
        fullName: 'Ava Patel',
        dateOfBirth: '1990-04-12',
        nationality: 'GB',
        email: 'ava.patel.synthetic@example.com',
        phone: '+44 7700 900101',
        customerType: 'retail',
      },
      identity: {
        idType: 'passport',
        idNumber: 'SYN-P-1001',
        idCountry: 'GB',
        idExpiry: '2030-01-01',
        nameOnId: 'Ava Patel',
        dobOnId: '1990-04-12',
      },
      address: {
        line1: '14 Synthetic Lane',
        city: 'Manchester',
        postcode: 'M1 1AE',
        country: 'GB',
        yearsAtAddress: 3,
      },
      employment: {
        status: 'employed',
        employerOrCompany: 'Northwind Demo Ltd',
        occupation: 'Analyst',
        annualIncomeGbp: 48000,
      },
      documents: [
        {
          type: 'passport_or_national_id',
          filename: 'ava_passport.pdf',
          status: 'provided',
          claimedName: 'Ava Patel',
          claimedDob: '1990-04-12',
        },
        {
          type: 'proof_of_address',
          filename: 'ava_utility.pdf',
          status: 'provided',
          claimedName: 'Ava Patel',
        },
      ],
      riskIndicators: {
        pepFlag: false,
        sanctionsFlag: false,
        adverseMediaFlag: false,
        countryRiskScore: 15,
        productRiskScore: 20,
        sourceOfFundsClarity: 'clear',
      },
    },
  },
  {
    id: 'case-missing-docs',
    title: 'Missing documents — Ben Ortega',
    personaKey: 'missing_documents',
    packet: {
      customerProfile: {
        fullName: 'Ben Ortega',
        dateOfBirth: '1985-09-02',
        nationality: 'ES',
        email: 'ben.ortega.synthetic@example.com',
        phone: '+44 7700 900102',
        customerType: 'retail',
      },
      identity: {
        idType: 'national_id',
        idNumber: 'SYN-N-2002',
        idCountry: 'ES',
        idExpiry: '2028-06-01',
        nameOnId: 'Ben Ortega',
        dobOnId: '1985-09-02',
      },
      address: {
        line1: '2 Demo Street',
        city: 'London',
        postcode: 'E1 6AN',
        country: 'GB',
        yearsAtAddress: 1.5,
      },
      employment: {
        status: 'self-employed',
        employerOrCompany: 'Ortega Consulting (Synthetic)',
        occupation: 'Consultant',
        annualIncomeGbp: 62000,
      },
      documents: [
        {
          type: 'passport_or_national_id',
          filename: 'ben_id.pdf',
          status: 'provided',
          claimedName: 'Ben Ortega',
          claimedDob: '1985-09-02',
        },
        {
          type: 'proof_of_address',
          filename: 'ben_address.pdf',
          status: 'missing',
        },
      ],
      riskIndicators: {
        pepFlag: false,
        sanctionsFlag: false,
        adverseMediaFlag: false,
        countryRiskScore: 25,
        productRiskScore: 20,
        sourceOfFundsClarity: 'partial',
      },
    },
  },
  {
    id: 'case-identity-mismatch',
    title: 'Identity mismatch — Carla Nguyen',
    personaKey: 'identity_mismatch',
    packet: {
      customerProfile: {
        fullName: 'Carla Nguyen',
        dateOfBirth: '1992-11-20',
        nationality: 'GB',
        email: 'carla.nguyen.synthetic@example.com',
        phone: '+44 7700 900103',
        customerType: 'retail',
      },
      identity: {
        idType: 'passport',
        idNumber: 'SYN-P-3003',
        idCountry: 'GB',
        idExpiry: '2029-03-15',
        nameOnId: 'Carolyn Nguyen',
        dobOnId: '1992-11-21',
      },
      address: {
        line1: '88 Fixture Road',
        city: 'Bristol',
        postcode: 'BS1 4DJ',
        country: 'GB',
        yearsAtAddress: 2,
      },
      employment: {
        status: 'employed',
        employerOrCompany: 'Fixture Softworks',
        occupation: 'Engineer',
        annualIncomeGbp: 71000,
      },
      documents: [
        {
          type: 'passport_or_national_id',
          filename: 'carla_passport.pdf',
          status: 'provided',
          claimedName: 'Carolyn Nguyen',
          claimedDob: '1992-11-21',
        },
        {
          type: 'proof_of_address',
          filename: 'carla_council_tax.pdf',
          status: 'provided',
          claimedName: 'Carla Nguyen',
        },
      ],
      riskIndicators: {
        pepFlag: false,
        sanctionsFlag: false,
        adverseMediaFlag: false,
        countryRiskScore: 20,
        productRiskScore: 25,
        sourceOfFundsClarity: 'clear',
      },
    },
  },
  {
    id: 'case-high-risk',
    title: 'High risk / sanctions-style — Diego Marsh',
    personaKey: 'high_risk',
    packet: {
      customerProfile: {
        fullName: 'Diego Marsh',
        dateOfBirth: '1978-01-30',
        nationality: 'GB',
        email: 'diego.marsh.synthetic@example.com',
        phone: '+44 7700 900104',
        customerType: 'sme',
      },
      identity: {
        idType: 'passport',
        idNumber: 'SYN-P-4004',
        idCountry: 'GB',
        idExpiry: '2027-12-01',
        nameOnId: 'Diego Marsh',
        dobOnId: '1978-01-30',
      },
      address: {
        line1: '1 Risk Crescent',
        city: 'Birmingham',
        postcode: 'B1 1AA',
        country: 'GB',
        yearsAtAddress: 5,
      },
      employment: {
        status: 'director',
        employerOrCompany: 'Marsh Holdings Synthetic Ltd',
        occupation: 'Director',
        annualIncomeGbp: 180000,
      },
      documents: [
        {
          type: 'passport_or_national_id',
          filename: 'diego_passport.pdf',
          status: 'provided',
          claimedName: 'Diego Marsh',
          claimedDob: '1978-01-30',
        },
        {
          type: 'proof_of_address',
          filename: 'diego_bank_statement.pdf',
          status: 'provided',
          claimedName: 'Diego Marsh',
        },
      ],
      riskIndicators: {
        pepFlag: true,
        sanctionsFlag: true,
        adverseMediaFlag: true,
        countryRiskScore: 70,
        productRiskScore: 65,
        sourceOfFundsClarity: 'unclear',
      },
    },
  },
  {
    id: 'case-borderline',
    title: 'Borderline warnings — Elena Brooks',
    personaKey: 'borderline_warnings',
    packet: {
      customerProfile: {
        fullName: 'Elena Brooks',
        dateOfBirth: '1988-07-07',
        nationality: 'GB',
        email: 'elena.brooks.synthetic@example.com',
        phone: '+44 7700 900105',
        customerType: 'retail',
      },
      identity: {
        idType: 'driving_licence',
        idNumber: 'SYN-D-5005',
        idCountry: 'GB',
        idExpiry: '2026-08-01',
        nameOnId: 'Elena Brooks',
        dobOnId: '1988-07-07',
      },
      address: {
        line1: '5 Amber Way',
        city: 'Leeds',
        postcode: 'LS1 2AB',
        country: 'GB',
        yearsAtAddress: 0.4,
      },
      employment: {
        status: 'employed',
        employerOrCompany: 'Amber Retail PLC (Synthetic)',
        occupation: 'Store Manager',
        annualIncomeGbp: 39000,
      },
      documents: [
        {
          type: 'passport_or_national_id',
          filename: 'elena_licence.pdf',
          status: 'provided',
          claimedName: 'Elena Brooks',
          claimedDob: '1988-07-07',
        },
        {
          type: 'proof_of_address',
          filename: 'elena_bill.pdf',
          status: 'provided',
          claimedName: 'E. Brooks',
        },
        {
          type: 'other_cv',
          filename: 'elena_cv.pdf',
          status: 'provided',
        },
      ],
      riskIndicators: {
        pepFlag: false,
        sanctionsFlag: false,
        adverseMediaFlag: false,
        countryRiskScore: 30,
        productRiskScore: 35,
        sourceOfFundsClarity: 'partial',
      },
    },
  },
];

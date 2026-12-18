
/**
 * Official scholarship source registry.
 * These are source domains, not verified individual scholarship listings.
 */
import { ALL_OFFICIAL_SCHOLARSHIP_DOMAINS } from '../../data/scholarshipSources.js';
export const SCHOLARSHIP_SOURCES = {
  india: [
    'scholarships.gov.in',
    'aicte.gov.in',
    'education.gov.in',
    'ugc.gov.in',
    'dst.gov.in',
    'online-inspire.gov.in',
    'jntataendowment.org',
    'adityabirlascholars.net',
    'inlaksfoundation.org'
  ],

  uk: [
    'chevening.org',
    'britishcouncil.in',
    'study-uk.britishcouncil.org',
    'cscuk.fcdo.gov.uk'
  ],

  canada: [
    'educanada.ca'
  ]
};

export const ALL_OFFICIAL_SCHOLARSHIP_DOMAINS = [
  ...new Set(Object.values(SCHOLARSHIP_SOURCES).flat())
];

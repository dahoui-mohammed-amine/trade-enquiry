import { sample } from './workflow.js';

export const businesses = [
  {
    id: 'plumbing',
    name: 'Northline Plumbing',
    initials: 'NP',
    choice: 'Plumber',
    tagline: 'Leaks, dripping taps and blocked drains.',
    headline: 'Plumbing repairs in Leeds',
    description: 'From a dripping tap to a blocked drain, tell us what’s happening and we’ll help you work out the next step.',
    photo: '/northline.jpg',
    photoAlt: 'Plumber working on the pipework under a kitchen sink',
    services: [
      ['Leaks', 'Help with leaking pipes and connections.'],
      ['Dripping taps', 'Find the cause of a persistent drip and repair it.'],
      ['Blocked drains', 'Clear slow or blocked sinks and household drains.'],
    ],
    prompt: 'What’s leaking or blocked? Tell us where it is and when it started.',
    email: 'hello@northline.example',
    subject: 'Dripping kitchen tap in LS6',
    sample: {
      ...sample,
      message: 'Hi, our kitchen tap in Headingley has been dripping since Monday, even when fully shut. Could you take a look this week?',
    },
  },
  {
    id: 'roofing',
    name: 'Ridgeline Roofing',
    initials: 'RR',
    choice: 'Roofer',
    tagline: 'Roof repairs and broken tiles.',
    headline: 'Roof repairs in Leeds',
    description: 'From wind damage to broken tiles, tell us what you’ve noticed and we’ll help you work out the next step.',
    photo: '/ridgeline.jpg',
    photoAlt: 'Roofer adjusting tiles on a pitched roof',
    services: [
      ['Roof repairs', 'Help with localised damage and signs of a roof leak.'],
      ['Broken tiles', 'Replace cracked, loose or missing roof tiles.'],
    ],
    prompt: 'What have you noticed on the roof? Tell us if any tiles are broken or if water is coming in.',
    email: 'hello@ridgeline.example',
    subject: 'Four broken roof tiles in LS6',
    sample,
  },
];

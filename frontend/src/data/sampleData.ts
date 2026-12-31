import type { Analysis } from '../types';

export const SAMPLE_REQUEST = `Hi team,

We're Hearth & Grain, a small neighborhood bakery opening our second location this autumn. We need a new website that replaces our outdated one-page site.

People should be able to browse our daily sourdough and pastry menu, find store hours and directions for both shops, and place catering inquiries through a contact form. It also needs to look great on phones because most of our customers find us on Instagram.

We'd like it to feel warm, modern, and trustworthy—not too flashy. Also thinking maybe customers could pre-order cakes later, so keep that in mind if possible. We already have our logo and some food photography from last year.

Let us know if you can help and how soon we could get started.

Thanks,
Maya`;

export const SAMPLE_ANALYSIS: Analysis = {
  isDemoData: true,
  summary:
    'Hearth & Grain needs a mobile-friendly website replacing their existing one-page site ahead of their second location opening. Core functionality is clear (menu, hours/directions for two shops, and catering inquiry form), while visual direction, cake pre-ordering scope, timeline, budget, and content-editing needs require clarification before quoting.',
  confirmed: [
    {
      id: 'c1',
      title: 'Replace existing single-page website',
      quote: 'replaces our outdated one-page site',
    },
    {
      id: 'c2',
      title: 'Display daily menu plus hours and directions for two locations',
      quote:
        'browse our daily sourdough and pastry menu, find store hours and directions for both shops',
    },
    {
      id: 'c3',
      title: 'Include a catering inquiry contact form',
      quote: 'place catering inquiries through a contact form',
    },
    {
      id: 'c4',
      title: 'Responsive mobile-first layout',
      quote: 'needs to look great on phones',
    },
    {
      id: 'c5',
      title: 'Existing brand logo and photography provided',
      quote: 'We already have our logo and some food photography from last year',
    },
  ],
  unclear: [
    {
      id: 'u1',
      title: 'Subjective visual direction',
      quote: 'feel warm, modern, and trustworthy—not too flashy',
      reason:
        'Style adjectives mean different things to different clients; reference sites or colour preferences will prevent rework.',
    },
    {
      id: 'u2',
      title: 'Future cake pre-ordering scope',
      quote: 'maybe customers could pre-order cakes later, so keep that in mind if possible',
      reason:
        'Unclear whether we should only leave room in the site structure or plan technical architecture for payments and pickup scheduling now.',
    },
    {
      id: 'u3',
      title: 'Target launch deadline',
      quote: 'opening our second location this autumn',
      reason:
        'Does the website need to launch before the grand opening date, and what is the exact target date?',
    },
  ],
  missing: [
    {
      id: 'm1',
      title: 'Budget range',
      reason:
        'No budget or investment tier is mentioned, which affects design depth and technical choices.',
    },
    {
      id: 'm2',
      title: 'Menu editing & CMS expectations',
      reason:
        'It is unknown whether staff need to update daily/seasonal menus themselves or send updates to a developer.',
    },
    {
      id: 'm3',
      title: 'Catering form fields & destination',
      reason:
        'Required inquiry fields (event date, headcount, budget) and the email inbox receiving submissions are not defined.',
    },
    {
      id: 'm4',
      title: 'Domain, hosting & copywriting ownership',
      reason:
        'No details on where the current site is hosted, who controls the domain, or who will write the final page copy.',
    },
  ],
  questions: [
    {
      id: 'q1',
      priority: 'High',
      relatedStatus: 'Missing',
      text: 'What is your target budget range for this website project?',
    },
    {
      id: 'q2',
      priority: 'High',
      relatedStatus: 'Unclear',
      text: 'Do you have a fixed launch date tied to the second location opening this autumn?',
    },
    {
      id: 'q3',
      priority: 'High',
      relatedStatus: 'Unclear',
      text: 'For future cake pre-ordering, do you expect online payments and pickup slots on the roadmap, or simply a link/inquiry form later?',
    },
    {
      id: 'q4',
      priority: 'Medium',
      relatedStatus: 'Missing',
      text: 'Will your team need to edit the daily sourdough and pastry menu yourselves, or does it stay mostly static?',
    },
    {
      id: 'q5',
      priority: 'Medium',
      relatedStatus: 'Unclear',
      text: 'Could you share 2–3 websites you admire to clarify what “warm, modern, and trustworthy” looks like to you?',
    },
    {
      id: 'q6',
      priority: 'Medium',
      relatedStatus: 'Missing',
      text: 'Which details should the catering inquiry form collect, and which email address should receive submissions?',
    },
    {
      id: 'q7',
      priority: 'Low',
      relatedStatus: 'Missing',
      text: 'Who currently manages your domain and hosting, and will you provide final written copy alongside the existing logo and photos?',
    },
  ],
  draftBrief: {
    title: 'Hearth & Grain — Multi-Location Bakery Website',
    objective:
      'Replace the current one-page website with a mobile-friendly editorial site showcasing daily sourdough and pastry offerings, details for both bakery locations, and a clear catering inquiry flow.',
    scopeNotes:
      'Includes existing logo and food photography. Cake pre-ordering is excluded from phase one unless requested after discovery; structure pages cleanly so ordering can be added later.',
    timelineBudget:
      'Target launch: TBD (autumn second-location opening). Budget: TBD pending client confirmation.',
    deliverables: [
      { id: 'd1', text: 'Discovery call & visual direction references', done: false },
      { id: 'd2', text: 'Responsive Home, Menu, and Locations pages', done: false },
      { id: 'd3', text: 'Store hours, addresses, and map links for both shops', done: false },
      { id: 'd4', text: 'Catering inquiry form with email notification', done: false },
      { id: 'd5', text: 'Mobile testing, basic SEO setup, and launch handoff', done: false },
    ],
  },
};

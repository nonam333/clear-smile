window.ED = {
  date: 'Thursday, 24 December 2026',
  news: [
    { id: 'kestrel', short: 'Kestrel-9B', src: 'Halden Labs', ago: '6 hours ago',
      title: 'A 9B open model lands within 3 points of the best closed models on coding',
      body: 'Halden Labs released Kestrel-9B under Apache 2.0. On a 500-task coding benchmark it scored 71, against 74 for the top closed model, and it runs on a single consumer GPU.',
      why: 'Cheap enough to run your own coding agents on the VPS instead of paying per call.',
      viz: 'scatter' },
    { id: 'memory', short: 'Shared memory', src: 'Open Agent Memory group', ago: '9 hours ago',
      title: 'Six agent frameworks agree on one shared memory format',
      body: 'Agents built with different tools can now read and write the same long-term store. One agent learns a fact, and every other agent on the project can use it.',
      why: 'Your Claude Code and Codex agents could share one project memory instead of separate notes.',
      viz: 'memory' },
    { id: 'ondevice', short: 'On-device API', src: 'Two major browsers', ago: '14 hours ago',
      title: 'A built-in on-device model API reaches stable in two major browsers',
      body: 'Web pages can call a small local model with no server and no key. Answers come back in about 140 ms on a mid-range phone, against roughly 820 ms for a cloud call.',
      why: 'FormPilot could read and fill fields with a local model, with no data leaving the browser.',
      viz: 'race' }
  ],
  repos: [
    { id: 'loom', name: 'tidewater/loom', short: 'loom', lang: 'TypeScript', stars: '31.4k', today: '+2,140', tag: 'Useful',
      latin: 'Loom parallelis',
      line: 'Runs up to 20 coding agents at once, each in its own git worktree, with one dashboard to review and merge their work.',
      why: 'It is your tmux setup, done properly.', viz: 'lanes', seed: 7, spines: 34, rings: 3 },
    { id: 'hollow', name: 'quietfox/hollow', short: 'hollow', lang: 'Rust', stars: '8.9k', today: '+1,410', tag: 'Mind-blowing',
      latin: 'Hollow mimetica',
      line: 'Watches you use a website once, then turns it into a typed API you can call from code.',
      why: 'The same idea as FormPilot. Worth reading how it finds fields.', viz: 'schema', seed: 19, spines: 22, rings: 2 },
    { id: 'voice', name: 'mirela-io/pocket-voice', short: 'pocket-voice', lang: 'Python', stars: '5.2k', today: '+910', tag: 'Useful',
      latin: 'Vox minima',
      line: 'An 80 MB text-to-speech model with natural Hindi and English that runs on a phone CPU.',
      why: 'Free, offline voiceovers for the Hindi channel.', viz: 'scrub', seed: 31, spines: 16, rings: 4 }
  ],
  papers: [
    { t: 'Plan, draft, delete: how self-editing improves reasoning', src: 'arXiv, cs.CL', line: 'Models that revise their own drafts solve more multi-step problems.' },
    { t: 'How errors compound in long agent runs', src: 'White paper, Northwind AI', line: 'Failure rate per step across 10,000 agent runs, and which checkpoints fix it.' },
    { t: 'Retrieval or long context? A cost study', src: 'arXiv, cs.IR', line: 'When a huge context window beats a search index, and when it costs far more.' },
    { t: 'Release checklist for open-weight models', src: 'Policy white paper, standards body', line: 'A proposed list of safety tests labs would publish with each model.' }
  ],
  paperLink: 'https://arxiv.org/list/cs.AI/recent'
};

window.ED = {
  date: 'Thursday, 24 December 2026',
  edition: 112,
  news: [
    { id: 'kestrel', kicker: 'Models', src: 'Halden Labs', ago: '6 hours ago', read: '3 min read',
      title: 'A 9B open model comes within three points of the best closed systems at writing code',
      dek: 'Kestrel-9B fits on one consumer graphics card and is free to use commercially.',
      body: [
        'Halden Labs released Kestrel-9B overnight under the Apache 2.0 licence. On a 500-task coding benchmark it scored 71. The strongest closed model on the same test scored 74, and the next best open model, more than seven times its size, scored 66.',
        'The lab credits most of the gain to training on agent transcripts rather than plain code, so the model learned to plan, run tests and fix its own mistakes. Running 100 typical tasks costs about 40 cents on rented hardware.'
      ],
      why: 'Cheap enough to run your own coding agents on the VPS instead of paying per call.',
      g: { t: 'Small model, close to the top', dek: 'Coding score against model size, log scale', src: 'Halden Labs benchmark sheet' },
      viz: 'scatter',
      stat: [{ v: '71', l: 'Kestrel-9B, 9B', n: 71, hi: 1 }, { v: '74', l: 'Best closed model', n: 74 }, { v: '66', l: 'Next open model, 70B', n: 66 }] },
    { id: 'memory', kicker: 'Agents', src: 'Open Agent Memory group', ago: '9 hours ago', read: '2 min read',
      title: 'Six agent frameworks agree on one format for long-term memory',
      dek: 'One agent learns a fact, and every agent on the project can use it.',
      body: [
        'Until now each agent tool kept its own notes in its own format. The new open format gives them one shared store with a common way to write, read and expire facts.',
        'The first six frameworks shipped support on the same day, and a reference server runs on a small VPS.'
      ],
      why: 'Your Claude Code and Codex agents could share one project memory instead of separate notes.',
      g: { t: 'How a fact travels', dek: 'Tap an agent to save a fact', src: 'Open Agent Memory specification' },
      viz: 'memory',
      stat: [{ v: '6', l: 'Frameworks shipped it on day one', hi: 1 }, { v: '4', l: 'Actions: write, read, link, expire' }, { v: '1', l: 'Small VPS runs the store' }] },
    { id: 'ondevice', kicker: 'Browsers', src: 'Two major browsers', ago: '14 hours ago', read: '2 min read',
      title: 'Web pages can now call a model that runs on the phone itself',
      dek: 'No server, no key, and answers in about 140 ms.',
      body: [
        'A built-in on-device model API reached the stable release of two major browsers. A page asks a small local model a question and gets the answer without any network call.',
        'On a mid-range phone a short answer takes about 140 ms. The same request to a cloud API takes roughly 820 ms once connecting and queueing are counted.'
      ],
      why: 'FormPilot could read and fill fields with a local model, with no data leaving the browser.',
      g: { t: 'Where the time goes', dek: 'One short request, played three times slower than real', src: 'Browser release notes, median of 50 runs' },
      viz: 'race',
      stat: [{ v: '140 ms', l: 'On the phone', n: 140, hi: 1 }, { v: '820 ms', l: 'Cloud API call', n: 820 }, { v: '0', l: 'Bytes leave the device' }] }
  ],
  repos: [
    { id: 'loom', name: 'tidewater/loom', lang: 'TypeScript', stars: 412, today: 96, found: 'A reply by the author of a well-known agent framework on a Hacker News thread. It has never been on GitHub trending.', miss: 'Under 500 stars and a plain README, so search ranks it low.', tag: 'Useful',
      spark: [2, 3, 5, 9, 14, 18, 21, 23, 25, 26, 27, 29, 30, 31.4],
      line: 'Runs up to 20 coding agents at once, each in its own git worktree, with one dashboard to review and merge their work.',
      why: 'It is your tmux setup, done properly.',
      g: { t: 'More agents, shorter day', dek: 'Drag to add agents. 40 tasks of 6 minutes each.', src: 'loom README example, sample figures' },
      viz: 'lanes' },
    { id: 'hollow', name: 'quietfox/hollow', lang: 'Rust', stars: 188, today: 41, found: 'The code link inside an arXiv paper on web agents, posted two days ago.', miss: 'Paper code links are rarely starred until the paper gets press.', tag: 'Mind-blowing',
      spark: [.1, .1, .2, .3, .5, .9, 1.6, 2.8, 4.1, 5.3, 6.4, 7.2, 8.1, 8.9],
      line: 'Watches you use a website once, then turns it into a typed API you can call from code.',
      why: 'The same idea as FormPilot. Worth reading how it finds fields.',
      g: { t: 'From clicks to an API', dek: 'Tap the fields as if you were filling the form', src: 'hollow demo recording' },
      viz: 'schema' },
    { id: 'voice', name: 'mirela-io/pocket-voice', lang: 'Python', stars: 61, today: 12, found: 'A Hugging Face model card that links back to it. The model was downloaded three times more this week than last.', miss: 'The stars are low because people use the model, not the repo.', tag: 'Useful',
      spark: [.12, .18, .24, .41, .98, 1.5, 2.1, 2.6, 3.05, 3.4, 3.9, 4.3, 4.81, 5.2],
      line: 'An 80 MB text-to-speech model with natural Hindi and English that runs on a phone CPU.',
      why: 'Free, offline voiceovers for the Hindi channel.',
      g: { t: 'Two weeks of stars', dek: 'Drag along the line to read any day', src: 'GitHub stargazers' },
      viz: 'scrub' }
  ],
  papers: [
    { t: 'Plan, draft, delete: how self-editing improves reasoning', src: 'arXiv, cs.CL', line: 'Models that revise their own drafts solve more multi-step problems.' },
    { t: 'How errors compound in long agent runs', src: 'White paper, Northwind AI', line: 'Failure rate per step across 10,000 agent runs, and which checkpoints fix it.' },
    { t: 'Retrieval or long context? A cost study', src: 'arXiv, cs.IR', line: 'When a huge context window beats a search index, and when it costs far more.' },
    { t: 'Release checklist for open-weight models', src: 'Policy white paper, standards body', line: 'A proposed list of safety tests labs would publish with each model.' }
  ],
  paperLink: 'https://arxiv.org/list/cs.AI/recent'
};

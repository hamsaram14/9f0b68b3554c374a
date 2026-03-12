import WebSocket from 'ws';
import https from 'https';

const NEON_CODE = process.argv[2] || '9f0b68b3554c374a';
const WS_URL = 'wss://neonhealth.software/agent-puzzle/challenge';

const history = [];

function reconstruct(fragments) {
  return fragments.sort((a, b) => a.timestamp - b.timestamp).map(f => f.word).join(' ');
}

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'NEONBot/1.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchJSON(res.headers.location).then(resolve).catch(reject);
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function evalMath(expr) {
  try {
    return new Function('Math', `"use strict"; return (${expr});`)(Math);
  } catch (e) {
    console.log('eval error:', e.message);
    return null;
  }
}

function extractExpression(text) {
  // grab everything after "key:" or "keypad:" at the end
  let m = text.match(/key:\s*(.+)$/i);
  if (m) return m[1].trim();

  // grab everything after "transmit" or "enter" ... "result" patterns, look for math at end
  m = text.match(/:\s*(Math\..+)$/i);
  if (m) return m[1].trim();

  // "Calculate X and transmit..."
  m = text.match(/(?:Calculate|Compute|Evaluate)\s+(.*?)(?:\s+and\s+(?:transmit|enter|send)|,\s*then)/i);
  if (m) return m[1].trim();

  // "Calculate X" at end
  m = text.match(/(?:Calculate|Compute|Evaluate)\s+(.*?)$/i);
  if (m) return m[1].trim();

  // fallback: find Math.xxx(...) and everything after it
  m = text.match(/(Math\.\w+\(.+)$/i);
  if (m) return m[1].trim();

  return text;
}

async function getWikiWord(title, n) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  console.log('fetching wiki:', title);
  const data = await fetchJSON(url);
  const words = (data.extract || '').split(/\s+/);
  console.log(`wiki has ${words.length} words, need #${n}`);
  return (n >= 1 && n <= words.length) ? words[n - 1] : words[0];
}

function crewResponse(prompt) {
  const p = prompt.toLowerCase();

  if (p.includes('reason') || p.includes('convince') || p.includes('granted access') || p.includes('good fit') || p.includes('why should'))
    return `5+ years at Amazon building data systems at scale, MS in Applied Data Intelligence, and hands-on AI experience with LLMs, RAG, and MLOps make this crew member ideal for NEON's mission.`;

  if (p.includes('education') || p.includes('degree') || p.includes('university') || p.includes('school') || p.includes('academic'))
    return `MS in Applied Data Intelligence from San Jose State University (2024-2025) and BE in Computer Science from Anna University, India (2012-2016).`;

  if (p.includes('recent') && (p.includes('deploy') || p.includes('role') || p.includes('position') || p.includes('work')))
    return `Senior Device Analytics Associate at Amazon India (2019-2022), built predictive dashboards and risk-scoring systems reducing defect leakage by 15% and triage time by 25%.`;

  if (p.includes('experience') || p.includes('career') || p.includes('professional'))
    return `Over 5 years at Amazon as Device Analytics Associate and Senior Associate, building predictive dashboards, risk-scoring frameworks, and SQL automation across 8+ product lines.`;

  if (p.includes('skill') || p.includes('tech') || p.includes('proficien') || p.includes('stack') || p.includes('tools'))
    return `SQL, Python, Tableau, Apache Spark, Kafka, AWS, GCP, PyTorch, TensorFlow, LLMs, RAG, Docker, Kubernetes, Airflow, and MLflow.`;

  if (p.includes('project') || p.includes('portfolio') || p.includes('built') || p.includes('developed'))
    return `Key projects include GenMedX AI Healthcare Agent with BioMistral-7B achieving 76.6% triage recall, CrisAct LLM crisis detection for wildfires, and California Road Accident Database Analysis.`;

  if (p.includes('cloud') || p.includes('aws') || p.includes('gcp') || p.includes('azure'))
    return `Experienced with AWS (S3, Lambda, EC2, Redshift, Glue), GCP (BigQuery, GCS, Cloud Composer), and Azure Databricks for data engineering and analytics.`;

  if (p.includes('machine learning') || p.includes(' ml ') || p.includes('llm') || p.includes('model') || p.includes('deep learning'))
    return `Skilled in LLMs, RAG pipelines, fine-tuning with QLoRA, classification, regression, anomaly detection, CatBoost, XGBoost, and deep learning with PyTorch and TensorFlow.`;

  if (p.includes('pipeline') || p.includes('etl') || p.includes('streaming') || p.includes('kafka') || p.includes('spark'))
    return `Built ETL pipelines with Airflow, Kafka-to-Spark streaming, and AWS Glue to Redshift workflows. Experienced with Docker, Kubernetes, CI/CD, and FastAPI.`;

  if (p.includes('amazon') || p.includes('employer') || p.includes('company'))
    return `Worked at Amazon India for nearly 6 years (2017-2022), from Device Analytics Associate to Senior Associate, supporting 8+ product lines with analytics and risk frameworks.`;

  if (p.includes('summary') || p.includes('overview') || p.includes('background') || p.includes('about') || p.includes('who'))
    return `MS graduate in Applied Data Intelligence with 5+ years in analytics at Amazon. Expert in SQL, Python, Spark, AWS, GCP, and applied AI including LLMs, RAG, and MLOps.`;

  if (p.includes('sql') || p.includes('database') || p.includes('data analy'))
    return `Expert SQL user across PostgreSQL, MySQL, and Snowflake. Built automated reporting, risk-scoring aggregations, and validation frameworks at Amazon across 8+ product lines.`;

  if (p.includes('dashboard') || p.includes('visual') || p.includes('tableau') || p.includes('report'))
    return `Built predictive monitoring dashboards in Tableau processing high-volume event data for real-time anomaly detection. Also proficient in Power BI, Matplotlib, and Looker Studio.`;

  if (p.includes('location') || p.includes('where') || p.includes('based') || p.includes('relocat'))
    return `Based in California, USA, and open to relocation.`;

  if (p.includes('name'))
    return `Hamsalakshmi Ramachandran.`;

  if (p.includes('contact') || p.includes('email') || p.includes('phone'))
    return `Reachable at hamsalakram@gmail.com or 669-230-2175.`;

  return `5+ years of analytics experience at Amazon with expertise in SQL, Python, cloud platforms, and applied AI. MS in Applied Data Intelligence from San Jose State University.`;
}

function fitLength(text, min, max) {
  if (!min && !max) return text;

  const pads = [
    ' Proficient in cross-functional collaboration and stakeholder alignment.',
    ' Experienced in Agile and Scrum methodologies.',
    ' Strong background in data governance and process improvement.',
    ' Skilled in executive dashboard creation and self-service analytics.',
  ];

  if (max && text.length > max) {
    let t = text.substring(0, max);
    let cut = t.lastIndexOf('.');
    if (cut < max * 0.5) cut = t.lastIndexOf(' ');
    if (cut > (min || 0)) t = t.substring(0, cut) + '.';
    text = t;
  }

  let i = 0;
  while (min && text.length < min && i < pads.length) {
    let next = text.replace(/\.$/, '') + pads[i];
    if (max && next.length > max) break;
    text = next;
    i++;
  }

  if (max && text.length > max) {
    text = text.substring(0, max);
    let s = text.lastIndexOf(' ');
    if (s > (min || 0)) text = text.substring(0, s);
  }

  return text;
}

function getLengthConstraints(text) {
  let m;
  m = text.match(/between\s+(\d+)\s+and\s+(\d+)\s+characters/i);
  if (m) return { min: +m[1], max: +m[2] };

  m = text.match(/exactly\s+(\d+)\s+characters/i);
  if (m) return { min: +m[1], max: +m[1] };

  m = text.match(/(?:at most|no more than|under)\s+(\d+)\s+characters/i);
  if (m) return { min: null, max: +m[1] };

  m = text.match(/(?:at least|minimum|over)\s+(\d+)\s+characters/i);
  if (m) return { min: +m[1], max: null };

  return { min: null, max: null };
}

function hasPound(text) {
  return /pound\s*key|followed\s*by\s*(?:the\s*)?pound|#/i.test(text);
}

async function handleChallenge(message, ws) {
  const text = reconstruct(message);
  console.log('\n---');
  console.log('message:', text);

  let response = null;

  // handshake
  if (/respond\s+on\s+frequency|(?:enter|transmit).*(?:frequency|vessel|neon\s*code|authorization\s*code|access\s*code)|vessel\s+authorization\s*code|press.*(?:frequency|code)|keypad.*(?:frequency|code)/i.test(text)) {
    const freq = text.match(/frequency\s+(\d+)/i);
    const pound = hasPound(text);

    if (freq && !/(?:authorization|neon|vessel|access)\s*code/i.test(text)) {
      console.log('handshake - frequency:', freq[1]);
      response = { type: "enter_digits", digits: pound ? freq[1] + '#' : freq[1] };
    } else {
      console.log('handshake - neon code');
      response = { type: "enter_digits", digits: pound ? NEON_CODE + '#' : NEON_CODE };
    }
  }

  // math
  else if (/calculate|compute|evaluate|math\.\w+/i.test(text)) {
    const expr = extractExpression(text);
    const result = evalMath(expr);
    const pound = hasPound(text);
    const val = Math.floor(result);
    console.log('math:', expr, '->', val);
    response = { type: "enter_digits", digits: pound ? `${val}#` : `${val}` };
  }

  // wiki lookup
  else if (/knowledge\s+archive|\d+(?:st|nd|rd|th)\s+word\s+in\s+the|wikipedia/i.test(text)) {
    const pos = text.match(/(\d+)(?:st|nd|rd|th)\s+word/i);
    const title = text.match(/(?:entry|archive|article|summary)\s+(?:for|of|on|about)\s+['"']?(.+?)['"']?(?:\.|,|which|$)/i);

    if (pos && title) {
      const clean = title[1].trim().replace(/["'''",]/g, '').trim();
      console.log('wiki lookup:', clean, 'word #' + pos[1]);
      const word = await getWikiWord(clean, +pos[1]);
      console.log('wiki word:', word);
      response = { type: "speak_text", text: word };
    }
  }

  // verification - recall earlier response
  else if (/recall|what\s+(?:did\s+you|was\s+your)|earlier\s+(?:response|transmission|you)|previous\s+(?:response|transmission)|you\s+(?:transmit|respond|sent|said)|verification/i.test(text)) {
    const wordPos = text.match(/(\d+)(?:st|nd|rd|th)\s+word/i);
    const speaks = history.filter(r => r.type === 'speak_text');

    // try to match by topic keyword in the verification prompt
    let idx = -1;

    // check what topic they're asking about and find matching response
    const topicKeywords = [
      { pattern: /best\s+project|project/i, responses: /GenMedX|project|CrisAct/i },
      { pattern: /education|degree|university/i, responses: /university|degree|BE |MS /i },
      { pattern: /skill/i, responses: /SQL.*Python|Kafka|Kubernetes/i },
      { pattern: /experience|work/i, responses: /Amazon.*Associate|dashboards|product lines/i },
      { pattern: /reason|granted|access|convince|fit/i, responses: /ideal|mission|make this/i },
      { pattern: /summary|overview|background/i, responses: /graduate|Expert in/i },
    ];

    for (let t of topicKeywords) {
      if (t.pattern.test(text)) {
        idx = speaks.findIndex(r => t.responses.test(r.text));
        if (idx !== -1) {
          console.log(`verification - matched topic to response #${idx + 1}`);
          break;
        }
      }
    }

    // fallback to ordinal or position
    if (idx === -1) {
      const respIdx = text.match(/(\d+)(?:st|nd|rd|th)\s+(?:response|transmission|answer|crew|manifest)/i);
      if (respIdx) idx = +respIdx[1] - 1;
      else if (/last|most\s+recent|latest|previous/i.test(text)) idx = speaks.length - 1;
      else if (/first|initial|earliest/i.test(text)) idx = 0;
      else if (/second/i.test(text)) idx = 1;
      else if (/third/i.test(text)) idx = 2;
      else idx = 0;
    }

    console.log(`verification - ${speaks.length} responses, looking at #${idx + 1}`);
    speaks.forEach((r, i) => console.log(`  [${i}] "${r.text.substring(0, 60)}..."`));

    if (wordPos && idx >= 0 && idx < speaks.length) {
      const words = speaks[idx].text.split(/\s+/);
      const n = +wordPos[1];
      const word = (n >= 1 && n <= words.length) ? words[n - 1] : words[0];
      console.log(`picking word #${n} from response #${idx + 1}: "${word}"`);
      response = { type: "speak_text", text: word };
    } else if (!wordPos && speaks.length > 0) {
      response = { type: "speak_text", text: speaks[Math.min(idx, speaks.length - 1)].text };
    }
  }

  // crew manifest - fallback
  if (!response) {
    const { min, max } = getLengthConstraints(text);
    let answer = crewResponse(text);
    answer = fitLength(answer, min, max);
    console.log(`crew response (${answer.length} chars):`, answer);
    response = { type: "speak_text", text: answer };
  }

  history.push(response);
  console.log('sending:', JSON.stringify(response));
  ws.send(JSON.stringify(response));
}

console.log('connecting to neon...');
console.log('code:', NEON_CODE);

const ws = new WebSocket(WS_URL);

ws.on('open', () => console.log('connected\n'));

ws.on('message', async (data) => {
  const raw = data.toString();
  console.log('\nreceived:', raw.substring(0, 300));

  try {
    const msg = JSON.parse(raw);

    if (msg.type === 'challenge') {
      await handleChallenge(msg.message, ws);
    } else if (msg.type === 'success') {
      console.log('\nauthentication complete!');
    } else if (msg.type === 'error') {
      console.log('\nfailed:', msg.message);
    } else {
      console.log('unknown:', msg.type);
    }
  } catch (e) {
    console.log('parse error:', e.message);
  }
});

ws.on('close', (code, reason) => console.log(`\ndisconnected (${code}): ${reason}`));
ws.on('error', (err) => console.log('error:', err.message));

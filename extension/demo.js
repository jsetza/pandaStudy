// Canned responses used when Demo mode is on (default). No network calls.
const PS_DEMO_TUTOR = {
  topic: 'integration by parts',
  restated_latex: '\\int x\\,e^{x}\\,dx',
  steps: [
    { text: 'Look at the shape of it: a polynomial multiplied by an exponential. That pairing is the textbook signal for integration by parts.', latex: '\\int u\\,dv \\;=\\; uv - \\int v\\,du' },
    { text: 'Choose u = x, because differentiating x makes it simpler — it collapses to 1. Whatever is left over becomes dv.', latex: 'u = x, \\qquad dv = e^{x}\\,dx' },
    { text: 'Now build the other two pieces: differentiate u, and integrate dv. The exponential integrates to itself.', latex: 'du = dx, \\qquad v = e^{x}' },
    { text: 'Substitute all four pieces into the formula. The new integral is easier than the one you started with — that is how you know u was right.', latex: '\\int x\\,e^{x}\\,dx \\;=\\; x\\,e^{x} - \\int e^{x}\\,dx' },
    { text: 'Finish the easy integral and remember the constant of integration. Factor out e^x to tidy the answer.', latex: '= x\\,e^{x} - e^{x} + C \\;=\\; e^{x}(x - 1) + C' }
  ],
  final_answer_latex: '\\boxed{\\,e^{x}(x-1) + C\\,}',
  key_idea: 'Pick u so it gets simpler when you differentiate — LIATE puts Algebraic (x) before Exponential (eˣ).'
};

const PS_DEMO_TUTORS = [
  {
    match: 'related rates',
    data: {
      topic: 'related rates',
      restated_latex: '\\frac{dV}{dt} \\;\\text{given}\\; \\frac{dr}{dt},\\; V=\\tfrac{4}{3}\\pi r^{3}',
      steps: [
        { text: 'Name what changes and what you know: the radius grows at a known rate, and you want the volume rate at one instant.', latex: '\\frac{dr}{dt}=2\\ \\text{cm/s},\\qquad r=5\\ \\text{cm}' },
        { text: 'Write the equation that ties the two quantities together before any calculus happens.', latex: 'V=\\tfrac{4}{3}\\pi r^{3}' },
        { text: 'Differentiate both sides with respect to time — every variable is a function of t, so the chain rule adds dr/dt.', latex: '\\frac{dV}{dt}=4\\pi r^{2}\\,\\frac{dr}{dt}' },
        { text: 'Only now plug in the instant you care about. Substituting too early freezes the radius and kills the rate.', latex: '\\frac{dV}{dt}=4\\pi (5)^{2}(2)' },
        { text: 'Multiply out and keep the units: volume per second, exactly what the question asked for.', latex: '=200\\pi\\ \\text{cm}^{3}/\\text{s}' }
      ],
      final_answer_latex: '\\boxed{\\,200\\pi\\ \\text{cm}^{3}/\\text{s}\\,}',
      key_idea: 'Relate first, differentiate with respect to time, substitute last — the chain rule is the whole trick.'
    }
  },
  {
    match: 'limits',
    data: {
      topic: 'limits & continuity',
      restated_latex: '\\lim_{x\\to 0}\\frac{\\sin 3x}{x}',
      steps: [
        { text: 'Direct substitution gives 0/0, so the limit needs reshaping — not guessing.', latex: '\\frac{\\sin 0}{0}=\\frac{0}{0}' },
        { text: 'Recall the one limit everything builds on: sin(u)/u tends to 1 as u tends to 0.', latex: '\\lim_{u\\to 0}\\frac{\\sin u}{u}=1' },
        { text: 'Force the denominator to match the sine argument by multiplying top and bottom by 3.', latex: '\\frac{\\sin 3x}{x}=3\\cdot\\frac{\\sin 3x}{3x}' },
        { text: 'Now u = 3x tends to 0 with x, so the fraction tends to 1 and the constant survives.', latex: '3\\cdot 1 = 3' }
      ],
      final_answer_latex: '\\boxed{\\,3\\,}',
      key_idea: 'Match the denominator to the sine argument; the standard limit does the rest.'
    }
  },
  {
    match: 'chain rule',
    data: {
      topic: 'chain rule',
      restated_latex: '\\frac{d}{dx}\\,\\sin\\!\\left(x^{2}\\right)',
      steps: [
        { text: 'Spot the nesting: an outer function sin acting on an inner function x squared.', latex: 'f(u)=\\sin u,\\qquad u=x^{2}' },
        { text: 'Differentiate the outer layer, keeping the inside untouched.', latex: "f'(u)=\\cos u" },
        { text: 'Differentiate the inner layer separately.', latex: "u'=2x" },
        { text: 'Multiply outer derivative by inner derivative — that product is the chain rule.', latex: '\\cos\\!\\left(x^{2}\\right)\\cdot 2x' }
      ],
      final_answer_latex: '\\boxed{\\,2x\\cos\\!\\left(x^{2}\\right)\\,}',
      key_idea: 'Peel the onion: derivative of the outside times derivative of the inside.'
    }
  }
];

function psDemoTutor(topicHint) {
  const hint = String(topicHint || '').toLowerCase();
  if (hint) {
    const hit = PS_DEMO_TUTORS.find((t) => hint.includes(t.match));
    if (hit) return hit.data;
  }
  return PS_DEMO_TUTOR;
}

function psDemoEssay(selection) {
  const clean = String(selection || '').replace(/\s+/g, ' ').trim();
  const m = clean.match(/^.*?[.!?](?=\s|$)/);
  let lead = (m ? m[0] : clean).trim();
  if (lead.length > 220) lead = lead.slice(0, 217).trimEnd() + '…';
  if (!lead) lead = 'Your opening sentence goes here.';
  const lower = lead.charAt(0).toLowerCase() + lead.slice(1);
  return {
    suggestions: [
      { rewrite: lead + ' That distinction matters: it is the difference between reporting what happens and explaining why it happens.', why: 'Adds the “so what” — your claim now carries a consequence instead of stopping at description.' },
      { rewrite: 'In other words, ' + lower.replace(/[.!?]$/, '') + ' — a small shift that lets the point land in half the words.', why: 'Restates the claim in plainer language so the reader gets your point on the first pass.' },
      { rewrite: lead + ' Without that move, the paragraph would only summarise events rather than argue a position.', why: 'Frames the sentence as a claim with a counterfactual, which is what analytical writing rewards.' }
    ]
  };
}
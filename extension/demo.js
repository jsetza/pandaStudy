// Canned responses used when Demo mode is on (default). No network calls.
const PS_DEMO_TUTOR = {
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
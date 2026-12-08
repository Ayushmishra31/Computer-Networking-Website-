/* ==========================================================
   NetLearn - shared JavaScript (vanilla, no libraries)
   ========================================================== */

// Helpers: $ selects one element, $$ selects all matching elements
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];


/* ----------------------------------------------------------
   1. Active page indicator + mobile hamburger menu
   ---------------------------------------------------------- */
const page = location.pathname.split("/").pop() || "index.html";

$$(".nav a").forEach((link) => {
  if (link.getAttribute("href") === page) {
    link.classList.add("active");
  }
});

$("#burger").onclick = () => $(".nav").classList.toggle("open");


/* ----------------------------------------------------------
   2. Scroll-to-top button
   ---------------------------------------------------------- */
const topBtn = $("#top");

addEventListener("scroll", () => {
  topBtn.style.display = scrollY > 300 ? "block" : "none";
});

topBtn.onclick = () => scrollTo({ top: 0, behavior: "smooth" });


/* ----------------------------------------------------------
   3. Featured slider (index.html)
   ---------------------------------------------------------- */
const slides = $$(".slide");

if (slides.length) {
  let current = 0;

  const showSlide = (n) => {
    slides[current].classList.remove("active");
    current = (n + slides.length) % slides.length;
    slides[current].classList.add("active");
  };

  $(".prev").onclick = () => showSlide(current - 1);
  $(".next").onclick = () => showSlide(current + 1);

  // Move to the next slide automatically every 6 seconds
  setInterval(() => showSlide(current + 1), 6000);
}


/* ----------------------------------------------------------
   4. Interactive quiz (index.html)
   Each question: [question text, answer options, correct index]
   ---------------------------------------------------------- */
const quiz = $("#quiz");

if (quiz) {
  const questions = [
    [
      "Which device forwards packets between different networks?",
      ["Hub", "Router", "Repeater", "Modem"],
      1,
    ],
    [
      "Which topology connects every node to one central device?",
      ["Star", "Bus", "Ring", "Mesh"],
      0,
    ],
    [
      "Which network type usually covers a single city?",
      ["PAN", "LAN", "MAN", "WAN"],
      2,
    ],
    [
      "Which device uses MAC addresses to forward frames inside a LAN?",
      ["Switch", "Firewall", "Router", "Access point"],
      0,
    ],
  ];

  let index = 0;
  let score = 0;

  const drawQuiz = () => {
    // Finished: show the score and a retake button
    if (index >= questions.length) {
      const message =
        score >= 3
          ? "Great work. Try the lessons page next."
          : "Review the lessons page and try again.";

      quiz.innerHTML = `
        <h3>Quiz complete</h3>
        <p>You scored ${score} out of ${questions.length}. ${message}</p>
        <button class="btn" id="again">Retake quiz</button>`;

      $("#again").onclick = () => {
        index = 0;
        score = 0;
        drawQuiz();
      };
      return;
    }

    // Otherwise show the current question
    const [text, options, answer] = questions[index];

    quiz.innerHTML =
      `<h3>Question ${index + 1} of ${questions.length}</h3><p>${text}</p>` +
      options
        .map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`)
        .join("");

    $$(".opt", quiz).forEach((button) => {
      button.onclick = () => {
        $$(".opt", quiz).forEach((b) => (b.disabled = true));

        const chosen = Number(button.dataset.k);
        if (chosen === answer) score++;

        // Colour the chosen button, and always reveal the correct one
        button.classList.add(chosen === answer ? "right" : "wrong");
        $$(".opt", quiz)[answer].classList.add("right");

        setTimeout(() => {
          index++;
          drawQuiz();
        }, 1200);
      };
    });
  };

  drawQuiz();
}


/* ----------------------------------------------------------
   5. FAQ accordion (about.html)
   ---------------------------------------------------------- */
$$(".acc button").forEach((button) => {
  button.onclick = () => {
    const wasOpen = button.classList.contains("open");

    $$(".acc button").forEach((b) => b.classList.remove("open"));
    if (!wasOpen) button.classList.add("open");
  };
});


/* ----------------------------------------------------------
   6. Category filter + live search (menu.html)
   ---------------------------------------------------------- */
const cards = $$("#items .card");

if (cards.length) {
  let category = "all";

  const applyFilters = () => {
    const term = $("#search").value.toLowerCase().trim();
    let visible = 0;

    cards.forEach((card) => {
      const matchesCategory = category === "all" || card.dataset.cat === category;
      const matchesSearch = card.textContent.toLowerCase().includes(term);
      const show = matchesCategory && matchesSearch;

      card.style.display = show ? "" : "none";
      if (show) visible++;
    });

    // Show the "no results" message when nothing matches
    $("#none").style.display = visible ? "none" : "block";
  };

  $$(".chip").forEach((chip) => {
    chip.onclick = () => {
      $$(".chip").forEach((c) => c.classList.remove("on"));
      chip.classList.add("on");
      category = chip.dataset.f;
      applyFilters();
    };
  });

  $("#search").oninput = applyFilters;
}


/* ----------------------------------------------------------
   7. Topology diagrams (gallery.html)
   Diagrams are drawn as SVG from simple node and line data.
   ---------------------------------------------------------- */

// Evenly spaced points on a circle (used by star, ring and mesh)
function ring(count, radius = 50) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i * 2 * Math.PI) / count - Math.PI / 2;
    return [100 + radius * Math.cos(angle), 70 + radius * Math.sin(angle)];
  });
}

// Turn pairs of node indexes into [x1, y1, x2, y2] line coordinates
function lines(nodes, pairs) {
  return pairs.map(([a, b]) => [...nodes[a], ...nodes[b]]);
}

// Every possible pair of nodes (used by the full mesh)
function allPairs(count) {
  const result = [];
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) result.push([i, j]);
  }
  return result;
}

const starNodes = [[100, 70], ...ring(6)];
const busNodes = [[40, 35], [80, 105], [120, 35], [160, 105]];
const treeNodes = [[100, 20], [55, 65], [145, 65], [30, 115], [80, 115], [120, 115], [170, 115]];

const topologies = {
  star: {
    nodes: starNodes,
    lines: lines(starNodes, [1, 2, 3, 4, 5, 6].map((i) => [0, i])),
  },
  bus: {
    nodes: busNodes,
    // One backbone cable plus a short drop line for every device
    lines: [[20, 70, 180, 70], ...busNodes.map(([x, y]) => [x, y, x, 70])],
  },
  ring: {
    nodes: ring(6),
    lines: lines(ring(6), [0, 1, 2, 3, 4, 5].map((i) => [i, (i + 1) % 6])),
  },
  mesh: {
    nodes: ring(5),
    lines: lines(ring(5), allPairs(5)),
  },
  tree: {
    nodes: treeNodes,
    lines: lines(treeNodes, [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]),
  },
};

function drawTopology(name) {
  const { nodes, lines } = topologies[name];

  const cables = lines
    .map(([x1, y1, x2, y2]) =>
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0b1f3a" stroke-width="2"/>`)
    .join("");

  const devices = nodes
    .map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="8" fill="#c9a227" stroke="#0b1f3a" stroke-width="2"/>`)
    .join("");

  return `<svg viewBox="0 0 200 140" role="img" aria-label="${name} topology diagram">${cables}${devices}</svg>`;
}

$$("[data-topo]").forEach((figure) => {
  figure.insertAdjacentHTML("afterbegin", drawTopology(figure.dataset.topo));
});


/* ----------------------------------------------------------
   8. Lightbox (gallery.html)
   ---------------------------------------------------------- */
const lightbox = $("#lightbox");

if (lightbox) {
  $$(".gal figure").forEach((figure) => {
    figure.onclick = () => {
      const caption = $("figcaption", figure).textContent;

      lightbox.innerHTML =
        $("svg", figure).outerHTML +
        `<p>${caption} (click or press Esc to close)</p>`;
      lightbox.classList.add("show");
    };
  });

  lightbox.onclick = () => lightbox.classList.remove("show");

  addEventListener("keydown", (e) => {
    if (e.key === "Escape") lightbox.classList.remove("show");
  });
}


/* ----------------------------------------------------------
   9. Contact form: real-time validation + confirmation popup
   ---------------------------------------------------------- */
const form = $("#form");

if (form) {
  // Each rule: [test function, error message shown to the user]
  const rules = {
    name: [(v) => v.trim().length >= 3, "Enter your full name (3+ characters)."],
    email: [
      (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "Enter a valid email, like name@example.com.",
    ],
    topic: [(v) => v !== "", "Choose a topic."],
    message: [(v) => v.trim().length >= 20, "Write at least 20 characters."],
  };

  const fields = $$("#form [name]");

  // Check one field, style it, show its message, and return true if valid
  const validate = (field) => {
    const [test, message] = rules[field.name];
    const valid = test(field.value);

    field.className = valid ? "ok" : "bad";
    field.nextElementSibling.textContent = valid ? "" : message;
    return valid;
  };

  // Validate while typing and when leaving a field
  fields.forEach((field) => {
    field.oninput = () => validate(field);
    field.onblur = () => validate(field);
  });

  form.onsubmit = (e) => {
    e.preventDefault();

    // Validate every field (no short-circuit, so all errors show)
    const allValid = fields.map(validate).every(Boolean);

    if (allValid) {
      $("#popup").classList.add("show");
      form.reset();
      fields.forEach((field) => (field.className = ""));
    }
  };

  $("#close").onclick = () => $("#popup").classList.remove("show");
}

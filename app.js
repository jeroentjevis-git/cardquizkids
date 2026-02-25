const DATA_PATH = "Birds/Database Birds.csv";
const IMAGE_DIR = "Birds";

const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const startBirdsButton = document.getElementById("start-birds");
const questionEl = document.getElementById("question");
const statusEl = document.getElementById("status");
const cardsEl = document.getElementById("cards");
const cardTemplate = document.getElementById("card-template");

let allBirds = [];
let currentQuestion = null;
let lastQuestionReference = null;
let activeAudio = null;
let fadeStartTimeoutId = null;
let fadeIntervalId = null;
let stopTimeoutId = null;

startBirdsButton.addEventListener("click", async () => {
  startBirdsButton.disabled = true;
  startBirdsButton.textContent = "Laden...";

  if (allBirds.length === 0) {
    try {
      allBirds = await loadBirds();
    } catch (error) {
      statusEl.textContent = "Kon de vogeldatabase niet laden.";
      startBirdsButton.disabled = false;
      startBirdsButton.textContent = "Vogels";
      console.error(error);
      return;
    }
  }

  if (allBirds.length < 3) {
    statusEl.textContent = "Minstens 3 vogels met foto nodig in de database.";
    startBirdsButton.disabled = false;
    startBirdsButton.textContent = "Vogels";
    return;
  }

  startScreen.classList.remove("active");
  quizScreen.classList.add("active");
  startBirdsButton.textContent = "Vogels";
  showNextQuestion();
});

async function loadBirds() {
  const csvText = await fetch(DATA_PATH).then((response) => {
    if (!response.ok) {
      throw new Error(`CSV kon niet worden geladen: ${response.status}`);
    }
    return response.text();
  });

  const rows = parseCsv(csvText);
  const validRows = rows.filter(
    (row) => row.reference && row.nameNl && row.imageFile && row.audioFile
  );

  return validRows;
}

function parseCsv(csvText) {
  const lines = csvText
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return [];
  }

  const birds = [];
  for (let i = 1; i < lines.length; i += 1) {
    const [reference, nameEnglish, nameNl] = lines[i].split(",").map((cell) => cell.trim());

    if (!reference || !nameNl) {
      continue;
    }

    const imageFile = resolveMediaFile(reference, nameEnglish, [
      ".jpg",
      ".jpeg",
      ".png",
      ".webp",
    ]);
    const audioFile = resolveMediaFile(reference, nameEnglish, [".mp3", ".wav", ".ogg"]);
    birds.push({
      reference,
      nameNl,
      nameEnglish,
      imageFile,
      audioFile,
    });
  }

  return birds;
}

function resolveMediaFile(reference, nameEnglish, extensions) {
  const safeEnglish = (nameEnglish || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  const candidates = [
    `${reference}`,
    `${reference}_${safeEnglish}`,
    `${reference}_${toTitleCaseTokens(safeEnglish)}`,
  ].filter(Boolean);

  for (const base of candidates) {
    for (const ext of extensions) {
      const fullPath = `${IMAGE_DIR}/${base}${ext}`;
      if (cachedFileExists(fullPath)) {
        return fullPath;
      }
    }
  }

  // Fallback for dataset mismatch where reference differs but English name matches filename.
  if (safeEnglish) {
    for (const knownPath of getKnownAssetPaths()) {
      const hasMatchingExtension = extensions.some((ext) =>
        knownPath.toLowerCase().endsWith(ext)
      );
      if (hasMatchingExtension && knownPath.toLowerCase().includes(safeEnglish)) {
        return knownPath;
      }
    }
  }

  return "";
}

function toTitleCaseTokens(value) {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("_");
}

// Built from current folder content so the prototype can map the provided files reliably.
function getKnownAssetPaths() {
  return [
    "Birds/Bird_001_Robin.jpg",
    "Birds/Bird_001_Robin.mp3",
    "Birds/Bird_002_Great_Tit.jpg",
    "Birds/Bird_002_Great_Tit.mp3",
    "Birds/Bird_003_Blackbird.jpg",
    "Birds/Bird_003_Blackbird.mp3",
    "Birds/Bird_004_Woodpecker.jpg",
    "Birds/Bird_004_Woodpecker.mp3",
    "Birds/Bird_005_Buzzard.jpg",
    "Birds/Bird_005_Buzzard.mp3",
    "Birds/Bird_006_House_Sparrow.jpg",
    "Birds/Bird_006_House_Sparrow.mp3",
    "Birds/Bird_007_Kingfisher.jpg",
    "Birds/Bird_007_Kingfisher.mp3",
    "Birds/Bird_008_Magpie.jpg",
    "Birds/Bird_008_Magpie.mp3",
    "Birds/Bird_009_Eurasian_Jay.jpg",
    "Birds/Bird_009_Eurasian_Jay.mp3",
    "Birds/Bird_010_Blue_Tit.jpg",
    "Birds/Bird_010_Blue_Tit.mp3",
  ];
}

const fileExistenceCache = new Map();

function cachedFileExists(path) {
  if (fileExistenceCache.has(path)) {
    return fileExistenceCache.get(path);
  }

  const exists = getKnownAssetPaths().includes(path);
  fileExistenceCache.set(path, exists);
  return exists;
}

function showNextQuestion() {
  statusEl.textContent = "";
  statusEl.className = "status";

  const correctBird = pickRandomBirdExcluding(lastQuestionReference);
  const wrongBirds = pickRandomUniqueBirds(2, [correctBird.reference]);
  const options = shuffleArray([correctBird, ...wrongBirds]);

  currentQuestion = {
    correctReference: correctBird.reference,
    options,
  };

  lastQuestionReference = correctBird.reference;
  questionEl.textContent = `Waar is de ${correctBird.nameNl}?`;

  renderCards(options);
}

function pickRandomBirdExcluding(excludedReference) {
  const candidates = allBirds.filter((bird) => bird.reference !== excludedReference);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function pickRandomUniqueBirds(amount, excludedReferences = []) {
  const excluded = new Set(excludedReferences);
  const pool = allBirds.filter((bird) => !excluded.has(bird.reference));
  const shuffled = shuffleArray(pool);
  return shuffled.slice(0, amount);
}

function renderCards(options) {
  cardsEl.innerHTML = "";

  options.forEach((bird) => {
    const card = cardTemplate.content.firstElementChild.cloneNode(true);
    const image = card.querySelector(".bird-image");
    const name = card.querySelector(".bird-name");
    const soundButton = card.querySelector(".card-footer");

    image.src = bird.imageFile;
    image.alt = bird.nameNl;
    name.textContent = bird.nameNl;

    soundButton.addEventListener("click", (event) => {
      event.stopPropagation();
      playBirdAudio(bird.audioFile);
    });
    card.addEventListener("click", () => handleAnswer(card, bird));
    cardsEl.appendChild(card);
  });
}

function handleAnswer(card, selectedBird) {
  const allCards = Array.from(cardsEl.querySelectorAll(".bird-card"));
  const isCorrect = selectedBird.reference === currentQuestion.correctReference;

  if (isCorrect) {
    allCards.forEach((item) => {
      item.disabled = true;
    });
    card.classList.add("correct");
    statusEl.textContent = "Goed gedaan!";
    statusEl.classList.add("correct");
    playBirdAudio(selectedBird.audioFile);
    window.setTimeout(showNextQuestion, 1200);
  } else {
    card.classList.add("wrong");
    statusEl.textContent = "Probeer nog eens.";
    statusEl.classList.add("wrong");
    card.disabled = true;

    // Keep the same question open so children can continue trying.
    window.setTimeout(() => {
      card.classList.remove("wrong");
      card.disabled = false;
      statusEl.textContent = "";
      statusEl.className = "status";
    }, 650);
  }
}

function playBirdAudio(audioPath) {
  if (!audioPath) {
    return;
  }

  stopActiveAudio();

  activeAudio = new Audio(audioPath);
  activeAudio.volume = 1;
  activeAudio.play().catch((error) => {
    console.error("Audio kon niet afgespeeld worden:", error);
  });

  // Start fading after 5s, fully silent at 8s.
  fadeStartTimeoutId = window.setTimeout(() => {
    const fadeDurationMs = 3000;
    const fadeStepMs = 100;
    const startedAt = Date.now();

    fadeIntervalId = window.setInterval(() => {
      if (!activeAudio) {
        clearInterval(fadeIntervalId);
        fadeIntervalId = null;
        return;
      }

      const elapsed = Date.now() - startedAt;
      const progress = Math.min(elapsed / fadeDurationMs, 1);
      activeAudio.volume = Math.max(1 - progress, 0);

      if (progress >= 1) {
        clearInterval(fadeIntervalId);
        fadeIntervalId = null;
      }
    }, fadeStepMs);
  }, 5000);

  stopTimeoutId = window.setTimeout(() => {
    stopActiveAudio();
  }, 8000);
}

function stopActiveAudio() {
  if (fadeStartTimeoutId) {
    window.clearTimeout(fadeStartTimeoutId);
    fadeStartTimeoutId = null;
  }

  if (fadeIntervalId) {
    window.clearInterval(fadeIntervalId);
    fadeIntervalId = null;
  }

  if (stopTimeoutId) {
    window.clearTimeout(stopTimeoutId);
    stopTimeoutId = null;
  }

  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
}

function shuffleArray(input) {
  const array = [...input];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

let correctAnswers = 0;
const appleSpots = [
  [0.31, 0.48], [0.4, 0.39], [0.59, 0.39], [0.69, 0.49],
  [0.34, 0.59], [0.66, 0.59], [0.49, 0.31], [0.5, 0.67],
  [0.25, 0.66], [0.75, 0.66], [0.42, 0.52], [0.58, 0.52]
];

function setup() {
  const canvas = createCanvas(500, 380);
  canvas.parent('tree-canvas');
  textFont('sans-serif');
  resizeTreeCanvas();
}

function draw() {
  background('#e8f5ff');

  noStroke();
  fill('#d9edc9');
  ellipse(width * 0.5, height * 1.08, width * 1.2, height * 0.45);

  drawTree();
  drawApples();

  noStroke();
  fill('#35513a');
  textAlign(CENTER, CENTER);
  textSize(18);
  text('答對 ' + correctAnswers + ' 題', width / 2, height - 24);
}

function drawTree() {
  const x = width / 2;
  const top = height * 0.2;
  const ground = height * 0.86;

  stroke('#79502f');
  strokeCap(ROUND);
  noFill();
  strokeWeight(max(12, width * 0.035));
  line(x, ground, x, top + height * 0.2);

  strokeWeight(max(7, width * 0.02));
  line(x, height * 0.53, width * 0.3, height * 0.37);
  line(x, height * 0.47, width * 0.38, height * 0.27);
  line(x, height * 0.51, width * 0.7, height * 0.35);
  line(x, height * 0.43, width * 0.62, height * 0.25);
  line(width * 0.3, height * 0.37, width * 0.25, height * 0.3);
  line(width * 0.38, height * 0.27, width * 0.36, height * 0.2);
  line(width * 0.7, height * 0.35, width * 0.75, height * 0.29);
  line(width * 0.62, height * 0.25, width * 0.64, height * 0.19);

  noStroke();
  fill('#79502f');
  ellipse(x, ground, width * 0.2, height * 0.045);
}

function drawApples() {
  for (let index = 0; index < correctAnswers; index += 1) {
    const spot = appleSpots[index % appleSpots.length];
    const extraRow = floor(index / appleSpots.length);
    const x = spot[0] * width + (extraRow ? (index % 2 ? 8 : -8) : 0);
    const y = spot[1] * height + extraRow * 18;
    const size = min(23, width * 0.055);
    const bob = index === correctAnswers - 1 ? sin(frameCount * 0.12) * 2 : 0;
    drawApple(x, y + bob, size);
  }
}

function drawApple(x, y, size) {
  noStroke();
  fill('#e53935');
  ellipse(x - size * 0.2, y, size * 0.55, size * 0.62);
  ellipse(x + size * 0.2, y, size * 0.55, size * 0.62);
  ellipse(x, y + size * 0.12, size * 0.77, size * 0.58);

  stroke('#694326');
  strokeWeight(2);
  line(x, y - size * 0.23, x + size * 0.04, y - size * 0.48);
}

function addCorrectAnswer() {
  correctAnswers += 1;
}

function resizeTreeCanvas() {
  const container = document.getElementById('tree-canvas');
  if (!container || !window.p5 || !document.querySelector('#tree-canvas canvas')) {
    return;
  }
  const canvasWidth = Math.max(260, container.clientWidth);
  resizeCanvas(canvasWidth, Math.min(420, Math.max(300, canvasWidth * 0.76)));
}

function windowResized() {
  resizeTreeCanvas();
}

window.addEventListener('h5p:answer', (event) => {
  if (event.detail.correct) {
    addCorrectAnswer();
  }
});

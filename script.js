const qrInput = document.getElementById('qrInput');
const button = document.getElementById('generateBtn');
const result = document.getElementById('result')
const canvas = document.getElementById('qrcanvas')
const ctx = canvas.getContext("2d") 

ctx.fillStyle = "black";
ctx.fillRect(20, 20, 50, 50)

button.addEventListener('click', function() {
  result.textContent= qrInput.value;
})


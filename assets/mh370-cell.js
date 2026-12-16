/* Didactic two-pass example. The three quantities are miss probabilities conditional on an object in this cell. */
(() => {
  'use strict'
  const root = document.getElementById('cell-lab')
  if (!root) return
  const sliders = root.querySelector('[data-inputs]')
  const fields = Array.from(root.querySelectorAll('input'))
  const reset = root.querySelector('button')
  const bars = root.querySelector('.ms-strips')
  function draw() {
    const [ratio,p,r] = fields.map(el => Number(el.value)/100)
    const overlap = ratio/2
    const once = 1 - ratio
    const miss = 1 - p
    const both = (1-r)*miss*miss + r*miss
    const values = [(1-p/2)**2, overlap + once*miss + overlap*miss*miss, overlap + once*miss + overlap*both]
    fields.forEach((el,i) => {
      el.previousElementSibling.value = el.value + '%'
      el.setAttribute('aria-valuetext',el.value + ' percent')
      root.querySelector('[data-cell="' + i + '"]').textContent = values[i].toFixed(4)
    })
    bars.querySelector('b').style.left = 50 - ratio*50 + '%'
    const shared = bars.querySelector('em')
    shared.style.width = 50*ratio + '%'
    shared.style.left = 50 - ratio*50 + '%'
    const piece = (overlap * 100).toFixed(1).replace(/\.0$/,'')
    root.querySelector('[data-status]').textContent =
      'Both passes reach ' + piece + '% of the square. The same fraction goes untouched. With the chosen dependence, the chance of two misses is ' +
      (values[2]*100).toFixed(2) + '%.'
  }
  sliders.addEventListener('input',draw)
  reset.addEventListener('click',() => {fields.forEach(el=>{el.value=el.defaultValue});draw()})
  draw()
  sliders.hidden = bars.hidden = reset.hidden = false
})()

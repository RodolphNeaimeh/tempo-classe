const $ = id => document.getElementById(id)
const teacher = location.pathname === '/'
const id = sessionStorage.tempo ||= Array.from(crypto.getRandomValues(new Uint8Array(16)),
  n => n.toString(16).padStart(2, '0')).join('')
const labels = ['Tout est clair', 'Un exemple, svp', 'Je suis perdu·e']
const colors = ['#24936a', '#eca337', '#d96955']
const sum = values => values.reduce((a,b) => a+b, 0)
let state, busy = false, timer, sequence = 0
$('role').textContent = teacher ? 'Professeur' : 'Étudiant'
$('pulse').textContent = teacher ? 'Compréhension' : 'Vous suivez ?'
$('inbox').textContent = teacher ? 'Questions à traiter' : 'Poser une question'
$('invite').hidden = !teacher
$('form').hidden = teacher

function notice(message) {
  clearTimeout(timer)
  $('toast').textContent = message
  $('toast').hidden = false
  timer = setTimeout(() => $('toast').hidden = true, 3500)
}

// Discard a poll that was overtaken by a user action.
async function sync(action, value) {
  if (busy) return false
  busy = !!action
  const request = ++sequence
  try {
    const response = await fetch('/api', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({teacher,id,action,value,version:state?.version}),
      signal:AbortSignal.timeout(5000)
    })
    const data = await response.json()
    if (request !== sequence) return false
    if (!response.ok) {
      notice(data.error)
      if (response.status === 403) $('status').textContent = 'Accès refusé'
      return false
    }
    $('status').textContent = 'En direct'
    $('status').className = 'ok'
    if (JSON.stringify(data) !== JSON.stringify(state)) {
      render(data)
      state = data
    }
    return true
  } catch (error) {
    if (request === sequence) {
      $('status').textContent = 'Reconnexion…'
      $('status').className = ''
      if (action) notice('Envoi non confirmé. Vérifiez la connexion.')
      console.error(error)
    }
    return false
  } finally {
    if (action) busy = false
  }
}

function sampleSlide(s) {
  const [title, text, prompt] = s.slide
  const tree = `<path fill="#85af79" d="M540 390Q580 292 684 321T800 290V450H500Z"/>
    <path fill="#336c53" d="M600 450Q704 305 800 334V450Z"/>
    <path fill="#133f35" d="M660 420l-10-192q-76 9-87-50t50-74q6-61 61-59t57 64q65 12 40 78-17 43-88 41l-7 192Z"/>
    <path d="M668 362V106m0 93-65-49m65 18 61-46m-61 142 69-67" fill="none" stroke="#aec477" stroke-width="4"/>
    ` + [[611,133],[637,184],[688,86],[740,164],[709,195]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="13" fill="#ff9460"/>`).join('')
  const landscape = `<path fill="#7da884" d="M502 450Q550 232 800 205V450Z"/>
    <path fill="#2b6955" d="M530 450Q600 320 800 290V450Z"/>
    <path fill="#153f35" d="M570 450Q700 352 800 355V450Z"/>
    <path fill="none" stroke="#153f35" stroke-width="4" d="M548 282l68-104 52 13 80-122m-38 7 38-7 6 39"/>`
  return `<div class="sample"><div class="sheet">
    <svg viewBox="0 0 800 450" aria-hidden="true"><circle cx="690" cy="150" r="142" fill="#f8d369"/>
    ${s.page===1 ? tree : landscape}</svg>
    <small>CAS PRATIQUE &nbsp; / &nbsp; 0${s.page} &nbsp; · &nbsp; DÉMO</small>
    <h3>${title}</h3><p>${text}</p><footer>${prompt}</footer></div></div>`
}

function render(s) {
  $('layout').hidden = false
  if (s.pages !== state?.pages) {
    $('page').replaceChildren(...Array.from({length:s.pages}, (_,i)=>new Option(i+1,i+1)))
    $('total').textContent = '/ '+s.pages
  }
  if (s.page !== state?.page || s.sample !== state?.sample) {
    $('stage').innerHTML = s.sample ? sampleSlide(s) : `<img alt="Support de cours · page ${s.page}" src="/slide/${s.page}">`
    const img = $('stage').querySelector('img')
    if (img) img.onerror = () => notice('Page indisponible. Rechargez la fenêtre.')
    $('page').value = s.page
    document.querySelector('dialog').close()
  }
  const locked = !teacher || s.phase !== 'idle'
  $('page').disabled = locked
  $('prev').hidden = $('next').hidden = !teacher
  $('prev').disabled = locked || s.page === 1
  $('next').disabled = locked || s.page === s.pages
  if (teacher) {
    $('people').textContent = s.online + ' en ligne'
    renderCounts(s)
    if (JSON.stringify(s.questions) !== JSON.stringify(state?.questions)) renderQuestions(s)
  } else {
    $('feedback').innerHTML = `<p>Votre retour sur la page ${s.page} reste anonyme.</p>` +
      labels.map((label,i)=>`<button data-action="signal" data-value="${i}" aria-pressed="${s.signal===i}" class="choice ${s.signal===i?'selected':''}"><span class="metric" style="margin:0"><i style="background:${colors[i]}"></i>${label} ${s.signal===i?'✓':''}</span></button>`).join('')
    if (s.phase === 'vote' && state?.phase !== 'vote') {
      document.querySelector('dialog').close()
      requestAnimationFrame(()=>$('quiz').scrollIntoView({block:'nearest'}))
    }
  }
  const quiz = quizHTML(s)
  if ($('quiz').dataset.html !== quiz) {
    $('quiz').innerHTML = quiz
    $('quiz').dataset.html = quiz
  }
}

function renderCounts(s) {
  const total = sum(s.counts)
  const [,example,lost] = s.counts
  let advice = 'Invitez la classe à donner son avis sur cette page.'
  if (lost) advice = 'Faites une pause. Reformulez la notion avant de lancer le quiz.'
  else if (example) advice = 'Illustrez la notion avec un cas concret, puis vérifiez la compréhension.'
  else if (total) advice = 'Les retours sont positifs. Testez la compréhension avec le quiz.'
  $('feedback').innerHTML = `<p>Page ${s.page} · ${total} retour${total>1?'s':''}</p>` +
    labels.map((label,i)=>`<div class="metric"><i style="background:${colors[i]}"></i>${label}<b>${s.counts[i]}</b></div>
    <div class="track"><div style="width:${100*s.counts[i]/(total||1)}%;background:${colors[i]}"></div></div>`).join('')+
    `<div class="tip"><b>Conseil pédagogique</b>${advice}</div>`
}

function renderQuestions(s) {
  $('amount').textContent = s.questions.length
  $('questions').innerHTML = s.questions.length ? '' : `<div class="empty">
    <svg width="50" height="42" viewBox="0 0 50 42" fill="none" stroke="#517566" stroke-width="2" aria-hidden="true">
    <rect x="14" y="9" width="34" height="26" rx="10" fill="#ddedb3"/>
    <path fill="white" d="M3 13Q3 3 13 3H27Q37 3 37 13V19Q37 29 27 29H16L7 36V27Q3 25 3 19Z"/>
    <path d="M11 15h4m3 0h4m3 0h4"/></svg><p>Les questions anonymes apparaîtront ici.</p></div>`
  for (const q of s.questions) {
    const article = document.createElement('article')
    article.innerHTML = `<small>PAGE ${q.page}</small><div></div><button data-action="resolve" data-value="${q.id}">✓ Marquer comme traitée</button>`
    article.querySelector('div').textContent = q.text
    $('questions').append(article)
  }
}

function quizHTML(s) {
  if (s.phase === 'idle') return teacher ? `<div class="launch"><div><small>QUIZ EXPRESS</small><h3>${s.title}</h3></div><button data-action="quiz">Lancer le quiz →</button></div>` : ''
  const review = s.phase === 'review'
  const results = s.results?.at(-1)
  let html = `<small>QUIZ · TOUR ${s.attempt}</small><h3>${s.prompt}</h3>`
  s.choices.forEach((choice,i) => {
    const mark = i===s.correct ? '✓ ' : ''
    if (teacher) html += `<p>${mark}${choice} · <b>${results[i]}</b></p>`
    else html += `<button data-action="answer" data-value="${i}" class="option ${i===s.answer?'selected':''} ${mark?'correct':''}" ${review||s.answer!==null?'disabled':''}>${mark}${choice} ${i===s.answer?'· Votre choix':''}</button>`
  })
  if (review) {
    if (teacher) {
      html += '<p>Bonnes réponses · '+s.results.map((r,i)=>`Tour ${i+1} : ${s.scores[i]}/${sum(r)}`).join(' → ')+'</p>'
    } else {
      html += `<p><b>${s.answer===null?'Tour terminé':s.answer===s.correct?'Bonne réponse !':'À revoir'}</b></p>`
    }
    html += `<p>${s.explanation}</p>`
  } else if (!teacher && s.answer!==null) html += '<p>Réponse reçue. En attente de la correction…</p>'
  if (teacher) html += `<div class="row"><button class="secondary" data-action="close">Terminer</button>${review?(s.attempt===1?'<button data-action="quiz">Revoter sur un autre cas</button>':''):`<button data-action="review" ${sum(results)?'':'disabled'}>Corriger (${sum(results)})</button>`}</div>`
  return html
}

$('page').onchange = async () => {
  const target = Number($('page').value)
  $('page').value = state.page
  await sync('page',target)
}
$('next').onclick = () => sync('page',state.page+1)
$('prev').onclick = () => sync('page',state.page-1)
$('form').onsubmit = async event => {
  event.preventDefault()
  const field = document.querySelector('textarea')
  if (!field.value.trim()) return notice('Écrivez une question avant l’envoi.')
  field.disabled = true
  if (await sync('ask',field.value)) {
    field.value = ''
    notice('Question transmise au professeur.')
  }
  field.disabled = false
}
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]')
  if (!button) return
  const {action,value} = button.dataset
  if (await sync(action,Number(value)) && action==='signal') notice('Retour enregistré.')
})
const dialog = document.querySelector('dialog')
$('stage').onclick = $('zoom').onclick = () => {
  $('large').innerHTML = $('stage').innerHTML
  dialog.showModal()
}
$('stage').onkeydown = event => {
  if (event.key === 'Enter') $('zoom').click()
}
$('large').onclick = event => event.target.classList.toggle('big')
$('exit').onclick = () => dialog.close()
async function poll() {
  await sync()
  setTimeout(poll,850)
}
poll()
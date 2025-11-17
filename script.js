// script.js - booking logic using localStorage
(function(){
  // Helpers
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const toastEl = document.getElementById('toast');

  function showToast(message, time=3000){
    toastEl.textContent = message;
    toastEl.classList.add('show');
    setTimeout(()=>toastEl.classList.remove('show'), time);
  }

  // Simple storage wrapper
  const STORAGE_KEY = 'pascual_bookings_v1';
  function loadBookings(){
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch(e) {
      console.error(e);
      return [];
    }
  }
  function saveBookings(list){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  // Render bookings list
  function renderBookings(){
    const list = loadBookings().sort((a,b)=> new Date(a.date+' '+a.time) - new Date(b.date+' '+b.time));
    const container = $('#booking-list');
    container.innerHTML = '';
    if(list.length===0){
      container.innerHTML = '<p class="muted">No bookings yet. Your bookings are saved locally on this browser.</p>';
      return;
    }
    list.forEach((b, idx) => {
      const div = document.createElement('div');
      div.className = 'booking-item';
      div.innerHTML = `<strong>${escapeHtml(b.fullName)}</strong> — ${escapeHtml(b.service)}<br>
        <small>${formatDate(b.date)} ${b.time}</small><br>
        <small class="muted">${escapeHtml(b.phone || '')} ${b.notes? ('• ' + escapeHtml(b.notes)) : ''}</small>
        <div style="margin-top:8px">
          <button data-idx="${idx}" class="outline small cancel-btn">Delete</button>
        </div>`;
      container.appendChild(div);
    });

    // wire delete
    $$('.cancel-btn').forEach(btn=>{
      btn.addEventListener('click', e=>{
        const idx = Number(btn.getAttribute('data-idx'));
        const arr = loadBookings();
        const removed = arr.splice(idx,1);
        saveBookings(arr);
        renderBookings();
        showToast('Booking deleted');
      });
    });
  }

  // Utility: very small html-escape
  function escapeHtml(s){ return String(s||'').replace(/[&<>"]/g, c=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
  function formatDate(d){ try { return new Date(d+'T00:00:00').toLocaleDateString(); } catch(e){ return d; } }

  // Check availability for a date, returns a set of booked times
  function bookedTimesOn(dateStr){
    const list = loadBookings();
    return new Set(list.filter(b=>b.date===dateStr).map(b=>b.time));
  }

  // Render slots
  function renderSlotsFor(dateStr){
    const slotsContainer = $('#slots');
    slotsContainer.innerHTML = '';
    if(!dateStr){
      slotsContainer.innerHTML = '<p class="muted">Please choose a date.</p>';
      return;
    }
    // standard office slots
    const slots = ['09:00','10:00','11:00','13:00','14:00','15:00'];
    const booked = bookedTimesOn(dateStr);
    slots.forEach(t=>{
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot';
      btn.textContent = t;
      if(booked.has(t)){
        btn.classList.add('disabled');
        btn.setAttribute('aria-disabled','true');
      } else {
        btn.addEventListener('click', ()=>{
          // prefill schedule form
          $('#date').value = dateStr;
          $('#time').value = t;
          document.getElementById('booking-form').scrollIntoView({behavior:'smooth'});
          showToast('Prefilled booking form for '+dateStr+' '+t);
        });
      }
      slotsContainer.appendChild(btn);
    });
  }

  // Booking form handler
  const form = document.getElementById('booking-form');
  form.addEventListener('submit', (ev)=>{
    ev.preventDefault();
    $('#form-error').textContent = '';
    const fullName = $('#fullName').value.trim();
    const phone = $('#phone').value.trim();
    const service = $('#service').value;
    const date = $('#date').value;
    const time = $('#time').value;
    const notes = $('#notes').value.trim();

    if(!fullName) return $('#form-error').textContent = 'Please enter full name.';
    if(!service) return $('#form-error').textContent = 'Please choose a service.';
    if(!date) return $('#form-error').textContent = 'Please pick a date.';
    if(!time) return $('#form-error').textContent = 'Please pick a time.';

    // check conflict
    const list = loadBookings();
    const conflict = list.find(b=> b.date===date && b.time===time);
    if(conflict){
      return $('#form-error').textContent = 'Selected slot is already booked. Please choose another time.';
    }

    list.push({fullName, phone, service, date, time, notes, createdAt: new Date().toISOString()});
    saveBookings(list);
    renderBookings();
    showToast('Appointment booked: '+formatDate(date)+' '+time);
    form.reset();
  });

  // Clear form
  $('#clear-form').addEventListener('click', ()=>{ form.reset(); $('#form-error').textContent=''; });

  // Availability date change
  $('#avail-date').addEventListener('change', (e)=> renderSlotsFor(e.target.value));

  // Quick actions
  document.getElementById('quick-schedule').addEventListener('click', ()=> document.querySelector('#schedule').scrollIntoView({behavior:'smooth'}));
  document.getElementById('quick-availability').addEventListener('click', ()=> document.querySelector('#availability').scrollIntoView({behavior:'smooth'}));

  // Nav buttons
  $$('.nav-btn').forEach(b=>{
    b.addEventListener('click', ()=> {
      const t = document.querySelector(b.getAttribute('data-target'));
      if(t) t.scrollIntoView({behavior:'smooth'});
    });
  });

  // Initial render
  renderBookings();

  // If user chooses a date on schedule form, update availability panel slots too
  $('#date').addEventListener('change', (e)=> {
    const val = e.target.value;
    if(val) $('#avail-date').value = val;
    renderSlotsFor(val);
  });

  // On page load, prefill today's date for convenience
  document.addEventListener('DOMContentLoaded', ()=>{
    const today = new Date().toISOString().slice(0,10);
    if(!$('#date').value) $('#date').value = today;
    if(!$('#avail-date').value) $('#avail-date').value = today;
    renderSlotsFor(today);
  });
})();
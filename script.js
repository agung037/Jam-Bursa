// ===================== KONFIGURASI BURSA =====================
var markets = [
  {
    id: 'jkt', city: 'Jakarta', exchange: 'IDX',
    tz: 'Asia/Jakarta', tzLabel: 'WIB • UTC+7', flag: 'id', flagAlt: 'Indonesia',
    hours: 'Sen–Jum | Sesi 1: 09:00–11:30 | Sesi 2: 13:30–15:50',
    openSessions:  [{ start: 9*60, end: 11*60+30 }, { start: 13*60+30, end: 15*60+50 }],
    breakSessions: [{ start: 11*60+30, end: 13*60+30 }]
  },
  {
    id: 'ny', city: 'New York', exchange: 'NYSE / NASDAQ',
    tz: 'America/New_York', tzLabel: 'ET', flag: 'us', flagAlt: 'United States',
    hours: 'Sen–Jum | 09:30–16:00 ET',
    openSessions: [{ start: 9*60+30, end: 16*60 }], breakSessions: []
  },
  {
    id: 'lon', city: 'London', exchange: 'LSE',
    tz: 'Europe/London', tzLabel: 'GMT/BST', flag: 'gb', flagAlt: 'United Kingdom',
    hours: 'Sen–Jum | 08:00–16:30 GMT',
    openSessions: [{ start: 8*60, end: 16*60+30 }], breakSessions: []
  },
  {
    id: 'tyo', city: 'Tokyo', exchange: 'TSE',
    tz: 'Asia/Tokyo', tzLabel: 'JST • UTC+9', flag: 'jp', flagAlt: 'Japan',
    hours: 'Sen–Jum | Pagi: 09:00–11:30 | Siang: 12:30–15:30',
    openSessions:  [{ start: 9*60, end: 11*60+30 }, { start: 12*60+30, end: 15*60+30 }],
    breakSessions: [{ start: 11*60+30, end: 12*60+30 }]
  },
  {
    id: 'sha', city: 'Shanghai', exchange: 'SSE',
    tz: 'Asia/Shanghai', tzLabel: 'CST • UTC+8', flag: 'cn', flagAlt: 'China',
    hours: 'Sen–Jum | Pagi: 09:30–11:30 | Siang: 13:00–15:00',
    openSessions:  [{ start: 9*60+30, end: 11*60+30 }, { start: 13*60, end: 15*60 }],
    breakSessions: [{ start: 11*60+30, end: 13*60 }]
  },
  {
    id: 'fra', city: 'Frankfurt', exchange: 'FSE / XETRA',
    tz: 'Europe/Berlin', tzLabel: 'CET/CEST', flag: 'de', flagAlt: 'Germany',
    hours: 'Sen–Jum | 09:00–17:30 CET',
    openSessions: [{ start: 9*60, end: 17*60+30 }], breakSessions: []
  },
  {
    id: 'hkg', city: 'Hong Kong', exchange: 'HKEX',
    tz: 'Asia/Hong_Kong', tzLabel: 'HKT • UTC+8', flag: 'hk', flagAlt: 'Hong Kong',
    hours: 'Sen–Jum | Pagi: 09:30–12:00 | Siang: 13:00–16:00',
    openSessions:  [{ start: 9*60+30, end: 12*60 }, { start: 13*60, end: 16*60 }],
    breakSessions: [{ start: 12*60, end: 13*60 }]
  },
  {
    id: 'syd', city: 'Sydney', exchange: 'ASX',
    tz: 'Australia/Sydney', tzLabel: 'AEST/AEDT', flag: 'au', flagAlt: 'Australia',
    hours: 'Sen–Jum | 10:00–16:00 AEST',
    openSessions: [{ start: 10*60, end: 16*60 }], breakSessions: []
  }
];

// ===================== HELPERS =====================
function getLocalParts(tz) {
  var now = new Date();
  var fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false, weekday: 'short'
  });
  var parts = fmt.formatToParts(now);
  function get(type) {
    var p = parts.find(function(x) { return x.type === type; });
    return p ? p.value : '';
  }
  var h = +get('hour'), m = +get('minute');
  return {
    year: +get('year'), month: +get('month'), day: +get('day'),
    hour: h, minute: m, second: +get('second'),
    weekday: get('weekday'),
    minutes: h * 60 + m
  };
}

function formatDate(p) {
  var days   = { Mon:'Senin', Tue:'Selasa', Wed:'Rabu', Thu:'Kamis', Fri:'Jumat', Sat:'Sabtu', Sun:'Minggu' };
  var months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  return (days[p.weekday] || p.weekday) + ', ' + p.day + ' ' + months[p.month - 1] + ' ' + p.year;
}

function getStatus(mkt, p) {
  if (p.weekday === 'Sat' || p.weekday === 'Sun') {
    return { status: 'closed', label: 'TUTUP (Weekend)' };
  }
  var mins = p.minutes, i, s, b;
  for (i = 0; i < mkt.openSessions.length; i++) {
    s = mkt.openSessions[i];
    if (mins >= s.start && mins < s.end) return { status: 'open', label: 'BUKA' };
  }
  for (i = 0; i < (mkt.breakSessions || []).length; i++) {
    b = mkt.breakSessions[i];
    if (mins >= b.start && mins < b.end) return { status: 'break', label: 'ISTIRAHAT' };
  }
  return { status: 'closed', label: 'TUTUP' };
}

function nextOpenTime(mkt, p) {
  var sessions = mkt.openSessions;
  var mins = p.minutes;
  var i;
  for (i = 0; i < sessions.length; i++) {
    if (mins < sessions[i].start) return { targetMins: sessions[i].start, daysAhead: 0 };
  }
  var daysAhead = 1;
  var order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var idx = order.indexOf(p.weekday);
  while (true) {
    idx = (idx + 1) % 7;
    daysAhead++;
    if (order[idx] !== 'Sat' && order[idx] !== 'Sun') break;
  }
  return { targetMins: sessions[0].start, daysAhead: daysAhead - 1 };
}

function formatCountdown(totalSecs) {
  if (totalSecs <= 0) return '00:00:00';
  var h   = Math.floor(totalSecs / 3600);
  var m   = Math.floor((totalSecs % 3600) / 60);
  var sec = totalSecs % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
}

// ===================== ANALOG CLOCK SVG =====================
// Hanya jarum jam dan menit (detik dihilangkan — tidak relevan).
// Setiap jarum dibungkus <g> agar rotate(angle,cx,cy) bekerja konsisten.
function buildClockSVG(id) {
  var CX = 75, CY = 75, R = 68;
  var markers = '';

  // 12 tanda jam pada lingkaran
  for (var i = 0; i < 12; i++) {
    var angle   = (i / 12) * 2 * Math.PI - Math.PI / 2;
    var isMajor = (i % 3 === 0);
    var r1 = isMajor ? R - 11 : R - 6;
    var x1 = (CX + r1       * Math.cos(angle)).toFixed(1);
    var y1 = (CY + r1       * Math.sin(angle)).toFixed(1);
    var x2 = (CX + (R - 2) * Math.cos(angle)).toFixed(1);
    var y2 = (CY + (R - 2) * Math.sin(angle)).toFixed(1);
    markers += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"'
             + ' stroke="var(--clock-tick)" stroke-width="' + (isMajor ? 3 : 1.2) + '" stroke-linecap="square"/>';
  }

  return [
    '<svg class="clock-svg" viewBox="0 0 150 150" xmlns="http://www.w3.org/2000/svg">',
      // Face
      '<circle cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="var(--clock-face)" stroke="var(--clock-rim)" stroke-width="3"/>',
      // Tick marks
      markers,
      // Jarum jam
      '<g id="hh-' + id + '" transform="rotate(0,' + CX + ',' + CY + ')">',
        '<line x1="' + CX + '" y1="' + (CY + 8) + '" x2="' + CX + '" y2="' + (CY - 34) + '"',
          ' stroke="var(--hand-hour)" stroke-width="5" stroke-linecap="square"/>',
      '</g>',
      // Jarum menit
      '<g id="mh-' + id + '" transform="rotate(0,' + CX + ',' + CY + ')">',
        '<line x1="' + CX + '" y1="' + (CY + 10) + '" x2="' + CX + '" y2="' + (CY - 52) + '"',
          ' stroke="var(--hand-min)" stroke-width="3" stroke-linecap="square"/>',
      '</g>',
      // Titik tengah
      '<circle cx="' + CX + '" cy="' + CY + '" r="4" fill="var(--clock-center)"/>',
      '<circle cx="' + CX + '" cy="' + CY + '" r="2" fill="var(--clock-face)"/>',
    '</svg>'
  ].join('');
}

// ===================== UPDATE JARUM =====================
function updateHands(id, h, m, s) {
  // Derajat rotasi dihitung dari posisi 12 (atas = 0°), searah jarum jam
  var hourDeg = (h % 12) / 12 * 360 + m / 60 * 30 + s / 3600 * 30;
  var minDeg  = m / 60 * 360 + s / 60 * 6;

  document.getElementById('hh-' + id).setAttribute('transform', 'rotate(' + hourDeg.toFixed(3) + ',75,75)');
  document.getElementById('mh-' + id).setAttribute('transform', 'rotate(' + minDeg.toFixed(3)  + ',75,75)');
}

// ===================== BUILD CARDS =====================
function buildCards() {
  var $c = $('#clocksContainer');
  $.each(markets, function(i, mkt) {
    var hoursHtml = mkt.hours.split('|').join('<br>');
    var html =
      '<div class="card" id="card-' + mkt.id + '">' +
        '<div class="card-header">' +
          '<img class="flag" src="https://flagcdn.com/w80/' + mkt.flag + '.png"' +
               ' alt="' + mkt.flagAlt + '" width="36" height="24">' +
          '<div>' +
            '<div class="city">'          + mkt.city     + '</div>' +
            '<div class="exchange-label">' + mkt.exchange + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="timezone">' + mkt.tz + ' &nbsp;•&nbsp; ' + mkt.tzLabel + '</div>' +
        '<div class="analog-clock">' + buildClockSVG(mkt.id) + '</div>' +
        '<div class="date"     id="date-'   + mkt.id + '">-</div>' +
        '<div class="status"   id="status-' + mkt.id + '">' +
          '<span class="status-text">-</span>' +
        '</div>' +
        '<div class="hours">' + hoursHtml + '</div>' +
        '<div class="countdown" id="cd-' + mkt.id + '"></div>' +
      '</div>';
    $c.append(html);
  });
}

// ===================== UPDATE LOOP =====================
function update() {
  $.each(markets, function(i, mkt) {
    var p  = getLocalParts(mkt.tz);
    var st = getStatus(mkt, p);

    $('#card-'   + mkt.id).attr('class', 'card ' + st.status);
    $('#status-' + mkt.id)
      .attr('class', 'status ' + st.status)
      .find('.status-text').text(st.label);
    $('#date-' + mkt.id).text(formatDate(p));

    updateHands(mkt.id, p.hour, p.minute, p.second);

    var $cd = $('#cd-' + mkt.id);
    if (st.status === 'open') {
      $cd.html('');
    } else {
      var next = nextOpenTime(mkt, p);
      var secs;
      if (next.daysAhead === 0) {
        secs = (next.targetMins - p.minutes) * 60 - p.second;
      } else {
        var toMid = (24 * 60 - p.minutes) * 60 - p.second;
        secs = toMid + (next.daysAhead - 1) * 86400 + next.targetMins * 60;
      }
      $cd.html('buka dalam <span class="cd-value">' + formatCountdown(secs) + '</span>');
    }
  });
}

// ===================== THEME TOGGLE =====================
$('#themeToggle').on('click', function() {
  var $html = $('html');
  var next = $html.attr('data-theme') === 'dark' ? 'light' : 'dark';
  $html.attr('data-theme', next);
  localStorage.setItem('jambursa-theme', next);
});

// ===================== INIT =====================
$(document).ready(function() {
  // Terapkan tema dari localStorage (default: light)
  var savedTheme = localStorage.getItem('jambursa-theme') || 'light';
  $('html').attr('data-theme', savedTheme);

  buildCards();
  update();
  setInterval(update, 1000);
});

(function () {
  var step = 1;
  var $ = function (id) { return document.getElementById(id); };
  var fields = ['caseId','opDate','userName','userEmail','caseType','amount','currency','method','entity','facts','tycArt','tycText','days','area','payHow','company','signer','replyTo'];

  function fmtDate(d) { return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function parseISO(s) { var p = (s || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function fmtAmount(v, cur) {
    var n = parseFloat(String(v).replace(',', '.'));
    if (isNaN(n)) return v + ' ' + cur;
    return n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + cur;
  }
  function joinList(a) {
    if (a.length <= 1) return a.join('');
    return a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
  }
  function val(id) { return $(id).value.trim(); }

  function build() {
    var f = {}; fields.forEach(function (k) { f[k] = val(k); });
    var cons = Array.prototype.slice.call(document.querySelectorAll('#cons input:checked')).map(function (i) { return i.value; });
    var opd = parseISO(f.opDate);
    var days = Math.max(1, parseInt(f.days, 10) || 5);
    var dl = new Date(); dl.setDate(dl.getDate() + days);
    var amount = fmtAmount(f.amount, f.currency);
    var alerts = [];

    var tipoTxt = {
      deuda: 'un saldo pendiente de regularización',
      reversion: 'una reversión del pago posterior a la liberación de los fondos',
      tyc: 'un incumplimiento de nuestros Términos y Condiciones',
      verificacion: 'una revisión de la operación'
    }[f.caseType];

    var subjects = {
      1: { deuda: 'Saldo pendiente en la operación ' + f.caseId, reversion: 'Pago revertido en la operación ' + f.caseId, tyc: 'Operación ' + f.caseId + ': incumplimiento de Términos y Condiciones', verificacion: 'Revisión de la operación ' + f.caseId + ': necesitamos su información' },
      2: { deuda: 'Intimación de regularización: operación ' + f.caseId, reversion: 'Intimación de restitución: operación ' + f.caseId, tyc: 'Intimación por incumplimiento de Términos y Condiciones: operación ' + f.caseId, verificacion: 'Segundo requerimiento de información: operación ' + f.caseId },
      3: { deuda: 'Último aviso antes de medidas: operación ' + f.caseId, reversion: 'Último aviso antes de medidas: operación ' + f.caseId, tyc: 'Último aviso antes de medidas: operación ' + f.caseId, verificacion: 'Último requerimiento de información: operación ' + f.caseId }
    };

    var L = [];
    L.push('Estimado/a ' + (f.userName || 'usuario') + ':');
    L.push('');
    var introByStep = {
      1: 'Le escribimos desde el área de ' + f.area + ' de ' + f.company + ' por la operación ' + f.caseId + (opd ? ', realizada el ' + fmtDate(opd) : '') + ', en la que detectamos ' + tipoTxt + '.',
      2: 'Le escribimos nuevamente desde el área de ' + f.area + ' de ' + f.company + ' por la operación ' + f.caseId + (opd ? ' del ' + fmtDate(opd) : '') + '. No recibimos una respuesta a nuestra comunicación anterior y la situación sigue sin resolverse.',
      3: 'Este es el último aviso que le enviamos desde el área de ' + f.area + ' de ' + f.company + ' por la operación ' + f.caseId + (opd ? ' del ' + fmtDate(opd) : '') + '. Las comunicaciones anteriores no tuvieron respuesta y la situación continúa sin regularizarse.'
    };
    L.push(introByStep[step]);
    L.push('');
    L.push('Los hechos registrados en nuestro sistema son los siguientes:');
    L.push('- Operación: ' + f.caseId);
    if (f.caseType !== 'verificacion') L.push('- Monto involucrado: ' + amount);
    L.push('- Método de pago: ' + f.method + (f.entity ? ' (' + f.entity + ')' : ''));
    if (f.facts) L.push('- Detalle: ' + f.facts);
    L.push('');

    if (f.caseType === 'tyc' || (f.tycArt && (f.caseType === 'reversion' || f.caseType === 'deuda'))) {
      if (f.tycArt) {
        L.push('Esta situación se encuadra en el artículo ' + f.tycArt + ' de nuestros Términos y Condiciones, que usted aceptó al registrarse' + (f.tycText ? ': «' + f.tycText + '»' : '') + '.');
        L.push('');
      } else alerts.push('Falta el artículo de los T&C: el correo es más sólido si lo cita.');
    }

    var due = fmtDate(dl);
    if (f.caseType === 'verificacion') {
      L.push('Para completar la revisión necesitamos que responda este correo con la documentación que respalde la operación (comprobantes de pago y datos del titular de la cuenta utilizada), hasta el ' + due + '.');
    } else if (f.caseType === 'tyc') {
      L.push('Le pedimos que regularice la situación' + (amount ? ' y, si corresponde, restituya ' + amount : '') + ' hasta el ' + due + '. ' + f.payHow);
    } else {
      L.push('Le solicitamos regularizar el monto de ' + amount + ' hasta el ' + due + '. ' + f.payHow);
    }
    L.push('');

    if (step === 1) {
      L.push('Si considera que hay un error o cuenta con información que no tuvimos en cuenta, puede responder este correo con los comprobantes y lo revisaremos.');
    } else {
      if (cons.length) {
        var pre = step === 2
          ? 'Si no recibimos la regularización o una respuesta dentro de ese plazo, ' + f.company + ' aplicará las siguientes medidas: '
          : 'Vencido el plazo indicado, y sin necesidad de un nuevo aviso, ' + f.company + ' aplicará las siguientes medidas: ';
        L.push(pre + joinList(cons) + '.');
      } else {
        alerts.push('No marcaste consecuencias. En los escalones 2 y 3 el correo pierde fuerza si no indica qué ocurre al vencer el plazo.');
      }
      L.push('');
      L.push('Si ya regularizó la situación o desea acordar una forma de pago, responda este correo con el comprobante o su propuesta y la evaluaremos antes del vencimiento.');
    }
    L.push('');
    L.push('Quedamos a disposición en ' + (f.replyTo || '[correo de contacto]') + '.');
    L.push('');
    L.push('Saludos cordiales,');
    L.push(f.signer);
    L.push('Área de ' + f.area + ' | ' + f.company);

    if (!f.userEmail) alerts.push('Falta el correo del usuario.');
    if (!f.facts) alerts.push('Falta el detalle de los hechos.');
    if (/nombre de la empresa|nombre y apellido/i.test(f.company + ' ' + f.signer)) alerts.push('Reemplazá los datos de ejemplo de empresa y firma.');

    $('to').value = f.userEmail;
    $('subject').value = subjects[step][f.caseType];
    $('body').value = L.join('\n');
    $('stepPill').textContent = 'Escalón ' + step;
    $('kAmount').textContent = f.caseType === 'verificacion' ? 'Sin monto' : amount;
    $('kDue').textContent = due;
    $('kType').textContent = { deuda: 'Saldo adeudado', reversion: 'Reversión de pago', tyc: 'Incumplimiento de T&C', verificacion: 'En revisión' }[f.caseType];
    $('kStep').textContent = ['', 'Aviso', 'Intimación', 'Último aviso'][step];
    $('alerts').innerHTML = '';
    alerts.forEach(function (a) { var d = document.createElement('div'); d.className = 'alert'; d.textContent = a; $('alerts').appendChild(d); });
    resetReview();
  }

  function resetReview() {
    document.querySelectorAll('.rv').forEach(function (c) { c.checked = false; });
    updateCopy();
  }
  function updateCopy() {
    var all = Array.prototype.every.call(document.querySelectorAll('.rv'), function (c) { return c.checked; });
    $('copy').disabled = !all;
  }
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.hidden = false;
    setTimeout(function () { t.hidden = true; }, 2600);
  }

  document.querySelectorAll('.rv').forEach(function (c) { c.addEventListener('change', updateCopy); });
  document.querySelectorAll('#steps button').forEach(function (b) {
    b.addEventListener('click', function () {
      step = +b.getAttribute('data-step');
      document.querySelectorAll('#steps button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      build();
    });
  });
  fields.forEach(function (k) { $(k).addEventListener('input', build); });
  $('cons').addEventListener('change', build);
  $('regen').addEventListener('click', build);
  $('copy').addEventListener('click', function () {
    var text = 'Para: ' + $('to').value + '\nAsunto: ' + $('subject').value + '\n\n' + $('body').value;
    function fallback() {
      var b = $('body'); b.focus(); b.select();
      toast('Seleccioné el mensaje: copialo con Ctrl+C');
    }
    try {
      navigator.clipboard.writeText(text).then(function () { toast('Correo copiado'); }, fallback);
    } catch (e) { fallback(); }
  });

  build();
})();

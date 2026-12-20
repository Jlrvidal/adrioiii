const $ = (id) => document.getElementById(id)
export function security(api, canEnroll) {
  const dialog = $('mfaDialog'),
    mfa = api.auth.mfa
  let factor,
    enrolling = false,
    userId,
    factors = []
  function clear() {
    $('mfaQR').removeAttribute('src')
    $('mfaQR').hidden = true
    $('mfaCode').value = ''
    $('mfaError').textContent = ''
    factor = null
    enrolling = false
  }
  function ask(id, qr) {
    clear()
    factor = id
    enrolling = Boolean(qr)
    $('mfaHelp').textContent = qr
      ? 'Escanea el código con tu aplicación de autenticación y escribe el código temporal. Guarda una copia segura del acceso a tu aplicación.'
      : 'Introduce el código de tu aplicación de autenticación.'
    if (qr) {
      $('mfaQR').src = qr
      $('mfaQR').hidden = false
    }
    dialog.showModal()
    $('mfaCode').focus()
  }
  async function cancel() {
    const id = factor,
      pending = enrolling
    clear()
    dialog.close()
    if (pending && id) await mfa.unenroll({ factorId: id }).catch(() => {})
    else if (id) await api.auth.signOut({ scope: 'local' })
  }
  $('dismissCode').onclick = $('cancelCode').onclick = cancel
  dialog.oncancel = (e) => {
    e.preventDefault()
    cancel()
  }
  $('enroll').onclick = async () => {
    if (!canEnroll() || factors.length) return
    const owner = userId
    $('enroll').disabled = true
    try {
      const { data, error } = await mfa.enroll({
        factorType: 'totp',
        issuer: 'Adrio III',
      })
      if (error) throw error
      if (owner === userId && canEnroll()) ask(data.id, data.totp.qr_code)
    } catch {
      $('mfaStatus').textContent =
        'No se pudo iniciar el registro. Comprueba que TOTP esté habilitado en Supabase.'
    } finally {
      $('enroll').disabled = false
    }
  }
  $('mfaForm').onsubmit = async (e) => {
    e.preventDefault()
    if (!factor) return
    const factorId = factor,
      code = $('mfaCode').value
    $('verifyCode').disabled = true
    try {
      const challenge = await mfa.challenge({ factorId })
      if (challenge.error) throw challenge.error
      if (factor !== factorId) return
      const { error } = await mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code,
      })
      if (error) throw error
      clear()
      dialog.close()
      // Volver a consultar al servidor con el nuevo JWT de nivel aal2.
      location.reload()
    } catch {
      $('mfaError').textContent =
        'No se pudo verificar el código. Prueba con el siguiente.'
      $('mfaCode').value = ''
    } finally {
      $('verifyCode').disabled = false
    }
  }
  return {
    session(session) {
      if (userId !== session?.user.id) {
        clear()
        dialog.close()
      }
      userId = session?.user.id
      factors = (session?.user.factors ?? []).filter(
        (f) => f.status === 'verified' && f.factor_type === 'totp',
      )
    },
    update() {
      $('enroll').hidden = !canEnroll() || !!factors.length
      if (factors.length) $('mfaStatus').textContent = 'Doble factor activado.'
      else if (!canEnroll())
        $('mfaStatus').textContent =
          'El doble factor requiere la migración 008.'
      else $('mfaStatus').textContent = ''
    },
    async prompt() {
      if (!userId || dialog.open) return
      const uid = userId
      const { data, error } = await mfa.listFactors()
      if (error || uid !== userId || dialog.open) return
      const verified = data.totp.find((f) => f.status === 'verified')
      if (verified) ask(verified.id)
    },
  }
}

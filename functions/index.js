const { onDocumentCreated, onDocumentUpdated, onDocumentWritten } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const logger = require('firebase-functions/logger');

initializeApp();
const db = getFirestore();

const stageNames = {
  aguardando: 'Aguardando envio',
  china: 'Em transporte na China',
  brasil: 'Em transporte no Brasil',
  organizador: 'Chegou à casa do organizador',
  compradores: 'Enviado aos compradores'
};

async function sendToTokenDocs(tokenDocs, title, body, url, tag) {
  const targets = [...new Map(tokenDocs.map(doc => ({ ref: doc.ref, token: doc.data().token }))
    .filter(x => typeof x.token === 'string' && x.token)
    .map(x => [x.token, x])).values()];
  if (!targets.length) {
    logger.warn('FCM notification skipped: no registered devices', { title });
    return;
  }
  for (let i = 0; i < targets.length; i += 500) {
    const batch = targets.slice(i, i + 500);
    const result = await getMessaging().sendEachForMulticast({
      tokens: batch.map(x => x.token),
      data: { title, body, url, tag },
      webpush: { headers: { Urgency: 'high', TTL: '86400' } }
    });
    const stale = [];
    const failures = [];
    result.responses.forEach((response, index) => {
      const code = response.error?.code || '';
      if (!response.success) failures.push(code || 'unknown');
      if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token')) {
        stale.push(batch[index].ref.delete());
      }
    });
    if (stale.length) await Promise.all(stale);
    if (result.failureCount) logger.warn('FCM delivery failures', {
      title, successCount: result.successCount, failureCount: result.failureCount,
      errorCodes: [...new Set(failures)]
    });
    else logger.info('FCM delivery completed', { title, successCount: result.successCount });
  }
}

async function sendToUsers(userIds, title, body, url = 'https://luhsch.github.io/lixie/#divisoes', tag = 'lixie-' + Date.now()) {
  const ids = [...new Set(userIds.filter(Boolean))];
  const tokenDocs = [];
  for (const uid of ids) {
    const snapshot = await db.collection('usuarios').doc(uid).collection('pushTokens').get();
    tokenDocs.push(...snapshot.docs);
  }
  return sendToTokenDocs(tokenDocs, title, body, url, tag);
}

async function sendToAllDevices(title, body, url, tag) {
  const snapshot = await db.collectionGroup('pushTokens').get();
  return sendToTokenDocs(snapshot.docs, title, body, url, tag);
}

exports.notifyNewDivision = onDocumentCreated('divisoes/{divisionId}', async event => {
  const division = event.data?.data();
  if (!division) return;
  await sendToAllDevices('✨ Nova divisão de box!',
    (division.box || 'Uma box') + ' está disponível para divisão. Confira os pacotes e participe.',
    'https://luhsch.github.io/lixie/#divisoes', 'divisao-' + event.params.divisionId);
});

exports.notifyNewSeller = onDocumentWritten('lojas/{sellerId}', async event => {
  const before = event.data.before.exists ? event.data.before.data() : null;
  const seller = event.data.after.exists ? event.data.after.data() : null;
  if (!seller?.ativo || before?.ativo) return;
  await sendToAllDevices('🛍️ Novo vendedor na Loja!',
    (seller.nome || 'Um novo vendedor') + ' chegou à Loja Lixie. Veja as cartas disponíveis.',
    'https://luhsch.github.io/lixie/#loja', 'vendedor-' + event.params.sellerId);
});

exports.notifyWishlistOffer = onDocumentWritten('lojas/{sellerId}/ofertas/{cardId}', async event => {
  const before = event.data?.before.exists ? event.data.before.data() : null;
  const after = event.data?.after.exists ? event.data.after.data() : null;
  if (!after || Number(after.quantidade) <= 0 || Number(after.preco) <= 0) return;
  if (before && Number(before.quantidade) > 0 && Number(before.preco) > 0) return;
  const sellerSnap = await db.collection('lojas').doc(event.params.sellerId).get();
  if (!sellerSnap.data()?.ativo) return;
  const cardCode = after.codigo || event.params.cardId;
  const wishlist = await db.collectionGroup('desejos').where('code', '==', cardCode).get();
  const users = wishlist.docs.map(doc => doc.ref.parent.parent?.id).filter(Boolean)
    .filter(uid => uid !== event.params.sellerId);
  if (!users.length) return;
  await sendToUsers(users, '💖 Carta da sua lista de desejos à venda!',
    cardCode + ' apareceu na Loja com ' + (sellerSnap.data().nome || 'um vendedor') + '. Confira agora.',
    'https://luhsch.github.io/lixie/#loja', 'desejo-' + event.params.sellerId + '-' + event.params.cardId);
});

exports.notifyDivisionStage = onDocumentUpdated('divisoes/{divisionId}', async event => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (!before || !after || before.etapa === after.etapa) return;

  const divisionId = event.params.divisionId;
  const participants = await db.collection('divisoes').doc(divisionId)
    .collection('reservas')
    .where('status', 'in', ['aguardando_pagamento', 'pago'])
    .get();
  if (participants.empty) return;

  const boxName = after.box || 'Box';
  const state = stageNames[after.etapa] || after.etapa || 'Atualizada';
  await sendToUsers(participants.docs.map(doc => doc.id), '📦 Sua divisão foi atualizada', boxName + ': ' + state,
    'https://luhsch.github.io/lixie/#divisoes', 'etapa-' + divisionId + '-' + after.etapa);
});

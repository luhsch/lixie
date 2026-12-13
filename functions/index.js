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

async function sendToUsers(userIds, title, body, url = 'https://luhsch.github.io/lixie/#divisoes') {
  const ids = [...new Set(userIds.filter(Boolean))];
  const refs = [];
  for (const uid of ids) {
    const tokens = await db.collection('usuarios').doc(uid).collection('pushTokens').get();
    tokens.docs.forEach(doc => refs.push({ ref: doc.ref, token: doc.data().token }));
  }
  const targets = [...new Map(refs.filter(x => typeof x.token === 'string' && x.token)
    .map(x => [x.token, x])).values()];
  if (!targets.length) {
    logger.warn('FCM notification skipped: no registered devices', { title, requestedUsers: ids.length });
    return;
  }
  for (let i = 0; i < targets.length; i += 500) {
    const batch = targets.slice(i, i + 500);
    const result = await getMessaging().sendEachForMulticast({
      tokens: batch.map(x => x.token),
      data: { title, body, url },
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

async function allSubscribedUsers() {
  const tokens = await db.collectionGroup('pushTokens').get();
  return [...new Set(tokens.docs.map(doc => doc.ref.parent.parent?.id).filter(Boolean))];
}

exports.notifyNewDivision = onDocumentCreated('divisoes/{divisionId}', async event => {
  const division = event.data?.data();
  if (!division) return;
  await sendToUsers(await allSubscribedUsers(), 'Nova divisão de box',
    (division.box || 'Uma box') + ' está disponível para divisão.');
});

exports.notifyNewSeller = onDocumentCreated('lojas/{sellerId}', async event => {
  const seller = event.data?.data();
  if (!seller?.ativo) return;
  await sendToUsers(await allSubscribedUsers(), 'Novo vendedor na Loja',
    (seller.nome || 'Um novo vendedor') + ' entrou na Loja Lixie.',
    'https://luhsch.github.io/lixie/#loja');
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
  await sendToUsers(users, 'Uma carta da sua lista de desejos está à venda',
    cardCode + ' apareceu na Loja com ' + (sellerSnap.data().nome || 'um vendedor') + '.',
    'https://luhsch.github.io/lixie/#loja');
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
  await sendToUsers(participants.docs.map(doc => doc.id), 'Atualização da sua divisão', boxName + ': ' + state);
});

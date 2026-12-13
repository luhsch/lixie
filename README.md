# lixie
Site para divulgar informações sobre cartas de My Little Pony da Kayou

## Divisões de box

A aba Divisões é exibida para contas autenticadas. Admins criam anúncios usando as boxes do catálogo; as reservas confirmadas atualizam o saldo de pacotes em uma transação do Firestore e abrem o WhatsApp do organizador. Pagamentos são combinados e confirmados manualmente pelo organizador.

As regras novas em `firestore.rules` precisam ser publicadas no Firebase para que a criação e as reservas funcionem com segurança. O prazo libera a vaga quando a pessoa abre Divisões depois do vencimento ou quando o prazo vence com o app aberto. Para expirar reservas de qualquer participante enquanto o app está fechado, é necessária uma função agendada no servidor.

### Push e avisos de atividade

O push usa o service worker existente, tokens por conta/dispositivo em `usuarios/{uid}/pushTokens` e funções em `functions/`. As funções avisam sobre nova divisão, novo vendedor, oferta nova para cartas da lista de desejos e mudança de situação das divisões. Para ativar no Firebase:

1. Gere/consulte a chave Web Push em **Configurações do projeto → Cloud Messaging → Web Push certificates** e coloque a chave pública em `vapidKey` no `config.js`.
2. Instale o Firebase CLI e faça login (`npm install -g firebase-tools` e `firebase login`). Dentro de `functions/`, instale as dependências com `npm install`.
3. Na pasta raiz do projeto, publique as funções que enviam os avisos com `firebase deploy --project lixie-abd09 --only functions`. Publique as regras separadamente quando elas também tiverem sido alteradas: `firebase deploy --project lixie-abd09 --only firestore:rules`.
4. Publique os arquivos web atualizados para que o service worker e o botão de inscrição cheguem aos dispositivos.

“Notificações ativadas” confirma que aquele navegador conseguiu gerar e salvar seu token; isso ainda não confirma o envio. Os avisos automáticos só saem depois que as Cloud Functions forem publicadas. A publicação de Cloud Functions exige o plano Blaze; há franquia sem custo para parte do uso, mas cobranças podem ocorrer se o projeto exceder as cotas. Confira os logs de `notifyNewDivision`, `notifyNewSeller`, `notifyWishlistOffer` e `notifyDivisionStage` no Firebase para ver se há tokens e se o FCM aceitou cada envio. Cada pessoa precisa ativar as notificações em cada navegador/dispositivo.


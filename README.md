# lixie
Site para divulgar informações sobre cartas de My Little Pony da Kayou

## Divisões de box

A aba Divisões é exibida para contas autenticadas. Admins criam anúncios usando as boxes do catálogo; as reservas confirmadas atualizam o saldo de pacotes em uma transação do Firestore e abrem o WhatsApp do organizador. Pagamentos são combinados e confirmados manualmente pelo organizador.

As regras novas em `firestore.rules` precisam ser publicadas no Firebase para que a criação e as reservas funcionem com segurança. O prazo libera a vaga quando a pessoa abre Divisões depois do vencimento ou quando o prazo vence com o app aberto. Para expirar reservas de qualquer participante enquanto o app está fechado, é necessária uma função agendada no servidor.

### Push e avisos de atividade

O push usa o service worker existente, tokens por conta/dispositivo em `usuarios/{uid}/pushTokens` e funções em `functions/`. As funções avisam sobre nova divisão, novo vendedor, oferta nova para cartas da lista de desejos e mudança de situação das divisões. Para ativar no Firebase:

1. Gere/consulte a chave Web Push em **Configurações do projeto → Cloud Messaging → Web Push certificates** e coloque a chave pública em `vapidKey` no `config.js`.
2. Instale as dependências de `functions/` e publique funções e regras com `firebase deploy --only functions,firestore:rules`.
3. Publique também os arquivos web atualizados para que o novo service worker e botão de inscrição cheguem aos dispositivos.

As pessoas precisam ativar as notificações novamente em cada navegador/dispositivo. O envio no servidor usa Firebase Cloud Messaging; sem a chave VAPID e as funções publicadas, a inscrição e os alertas externos não funcionam.


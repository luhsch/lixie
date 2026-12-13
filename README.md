# lixie
Site para divulgar informações sobre cartas de My Little Pony da Kayou

## Divisões de box

A aba Divisões é exibida para contas autenticadas. Admins criam anúncios usando as boxes do catálogo; as reservas confirmadas atualizam o saldo de pacotes em uma transação do Firestore e abrem o WhatsApp do organizador. Pagamentos são combinados e confirmados manualmente pelo organizador.

As regras novas em `firestore.rules` precisam ser publicadas no Firebase para que a criação e as reservas funcionem com segurança. O prazo libera a vaga quando a pessoa abre Divisões depois do vencimento ou quando o prazo vence com o app aberto. Para expirar reservas de qualquer participante enquanto o app está fechado, é necessária uma função agendada no servidor.



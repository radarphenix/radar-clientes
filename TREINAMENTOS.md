# Treinamentos (menu Treinamentos → Materiais)

Manuais (PDF), fotos e vídeos de treinamento dos processos da Phenix. Criado em 23/12/2026.

## Como funciona

| O quê | Onde |
|---|---|
| Arquivos | Google Drive do Radar (conta radarphenix, escopo `drive.file`), pasta **Treinamentos Radar/<treinamento>/{Documentos,Fotos,Videos}** |
| Originais sem redução + texto do WhatsApp | **Treinamentos Radar - Originais/<treinamento>/** (não aparece no Radar) |
| Servidor | Edge Function `treinamentos-arquivos` (`?lista=1` lista; `?arquivo=<id>` entrega, só se estiver dentro de "Treinamentos Radar") |
| Acesso | Permissão `treinamentos` no catálogo (`radar_pode`); padrão **só admin**. Migration `20261223120000_treinamentos.sql` |
| Tela | `src/treinamentos/PaginaTreinamentos.jsx` |
| Banco | Sem tabela: o Drive é a fonte. Treinamento novo = pasta nova no Drive (enviada pelo app do Radar) |

Nada fica público: o arquivo passa pela função com a sessão de quem abriu. Deploy da função é **manual**
(o workflow só publica a função da feira): `supabase functions deploy treinamentos-arquivos --use-api`.

## Padrão de redução (igual para todo material)

- Foto: JPEG, lado maior até 1280 px, `ffmpeg -q:v 6`.
- Vídeo: H.264 main, lado menor até 480 px, `-crf 30 -preset slow`, áudio AAC 48k mono, `+faststart`.
- Original guardado sem alteração em "Originais". Envio pelo script com `.env.google-drive.local`
  (mesmo app OAuth, senão o Radar não enxerga o arquivo) e conferência por MD5.

## Feltro com Emenda (23/12/2026)

Fonte: conversa do WhatsApp de 22/12/2026, 08h30 a 12h07 (depois disso é "Outro assunto", fora do escopo).
Original: 109 MB → reduzido 23 MB (28 fotos 1,2 MB; 15 vídeos 22 MB). 88 arquivos enviados, 88 com MD5 conferido.
Nome no Drive: `Foto NN - 22-12 HHhMM (WAxxxx)` — a hora e o número do WhatsApp ligam ao original.

Registros do chat **pendentes de validação** (não estão confirmados no manual): puxar 2 a 3 cm por vez;
1 loop por metro no máximo, distância 50 cm; passar o fio de 15 em 15 cm; calandra média 1,4; abertura
entre dentes ~0,35; fio 0,6 colorido; mesa com luz por baixo. Fora do escopo: MEK/resina (10h00) e
sentido do rolo na caixa (10h58, embalagem).

### Inventário (caminho no Drive, bytes, MD5)

```
Documentos/Phenix_Manual_Processo_Feltro_com_Emenda_Rev05.pdf	4006755	d1061a0f7eaabfad04298dd67631ac84
Fotos/Foto 01 - 22-12 08h34 (WA0013).jpg	43367	0bcca70ba0bf86b6916e9773eb0f1627
Fotos/Foto 02 - 22-12 08h35 (WA0015).jpg	40878	f9c5cb43475af5bd412088387de345d7
Fotos/Foto 03 - 22-12 08h39 (WA0019).jpg	38722	afc9d5714f730980fb12f5452ef1c609
Fotos/Foto 04 - 22-12 08h42 (WA0021).jpg	48510	73d5b8fcb7ff204c8cf0176ea3c04f83
Fotos/Foto 05 - 22-12 08h45 (WA0026).jpg	42214	96d9c06aa4b88c1409ae39f577fcb931
Fotos/Foto 06 - 22-12 11h17 (WA0115).jpg	44316	5d4d96dd67af2956ae495a1ecc6b7415
Fotos/Foto 07 - 22-12 11h18 (WA0117).jpg	42586	974a1fd03324946ea0a33b55a7b1bfaa
Fotos/Foto 08 - 22-12 11h20 (WA0123).jpg	50836	43c19c6974c57e61e18728564219e2b4
Fotos/Foto 09 - 22-12 11h21 (WA0126).jpg	52296	bfa2845d4fe170a1680bc1ed62342fef
Fotos/Foto 10 - 22-12 11h23 (WA0128).jpg	57977	8dfc2743669ad5b538f54b20479d8ebb
Fotos/Foto 11 - 22-12 11h24 (WA0130).jpg	45354	ff293a531ffb31cb9f55d33d63ba582b
Fotos/Foto 12 - 22-12 11h25 (WA0132).jpg	18377	74fc3c9df8e003cfa7fa8b20de617206
Fotos/Foto 13 - 22-12 11h28 (WA0134).jpg	29432	a436866f2947d47a5c9243508f5bb330
Fotos/Foto 14 - 22-12 11h29 (WA0138).jpg	36304	93cac43fec40747517d54bc05f2c8233
Fotos/Foto 15 - 22-12 11h33 (WA0141).jpg	51869	f688cef2723b0b39a85d23c078ff0a06
Fotos/Foto 16 - 22-12 11h33 (WA0143).jpg	40721	32ba652b596e8b33c0d6eeeedab805aa
Fotos/Foto 17 - 22-12 11h34 (WA0145).jpg	32371	b9a377561b61a1278f0cf00da87a3aae
Fotos/Foto 18 - 22-12 11h37 (WA0154).jpg	27222	311759daf9c15ba6cf2e032de7ae44d7
Fotos/Foto 19 - 22-12 11h38 (WA0156).jpg	31993	24885020c8161fca192674832e20acf2
Fotos/Foto 20 - 22-12 11h39 (WA0159).jpg	42716	9945ec405a36c1964305b07ca9fcde3e
Fotos/Foto 21 - 22-12 11h41 (WA0164).jpg	39968	0d6fbe2aaa2d5b455ee6c9bf899f7bb8
Fotos/Foto 22 - 22-12 11h43 (WA0170).jpg	44962	03b6217e0d334e15ba5659a7c33fd11f
Fotos/Foto 23 - 22-12 11h47 (WA0173).jpg	65386	785e7cec77287cb243a8c986780eefdc
Fotos/Foto 24 - 22-12 12h33 (WA0207).jpg	43005	850c2c38b206fae16e2b5d8e778adcb1
Fotos/Foto 25 - 22-12 12h33 (WA0210).jpg	43972	68ac06c1f54707a0aad4a0b368217bc5
Fotos/Foto 26 - 22-12 12h34 (WA0213).jpg	51395	6f3523f9656b8a61fa0f5321db2b358f
Fotos/Foto 27 - 22-12 12h35 (WA0215).jpg	44309	288d13284013f2c32098ec28b195af29
Fotos/Foto 28 - 22-12 12h35 (WA0217).jpg	39171	f2a2912d32dff52af74ba8711b34e767
Videos/Video 01 - 22-12 08h33 (WA0011).mp4	1367767	a6e724b23406979064d5c1cc5492a1f7
Videos/Video 02 - 22-12 08h36 (WA0017).mp4	2110582	e9f573e027ef05ffc3d18d4200607cda
Videos/Video 03 - 22-12 08h44 (WA0023).mp4	696798	5dd9e6a17c38ff036dc6f36ab81a9d1e
Videos/Video 04 - 22-12 08h46 (WA0028).mp4	1714407	958ae2ee9e7d3df63764963eeced2bdd
Videos/Video 05 - 22-12 08h52 (WA0035).mp4	1009359	1b3e61c6664c8802a0d90fa9ab1754a4
Videos/Video 06 - 22-12 09h09 (WA0045).mp4	1262475	65bcc87d9c98a721d96359269f92afab
Videos/Video 07 - 22-12 09h14 (WA0049).mp4	1580468	acb627a0b1d48b769acf16eb5ee52d18
Videos/Video 08 - 22-12 09h21 (WA0057).mp4	2078791	b1a65bd10f031d23de12bafdb4a5da87
Videos/Video 09 - 22-12 09h28 (WA0062).mp4	2862117	2e861f75bc6f764e8582443d3d4e4e92
Videos/Video 10 - 22-12 11h18 (WA0120).mp4	483573	8afd440a234c409947a0d9e8719d01c9
Videos/Video 11 - 22-12 11h20 (WA0124).mp4	1996553	2b02d91ac0f73e6d4613f48825abf44a
Videos/Video 12 - 22-12 11h29 (WA0136).mp4	314445	107f496cdb1de9b48e5de303316a81b9
Videos/Video 13 - 22-12 11h34 (WA0147).mp4	371452	1ae90f8104a9718124791fadd2d173e9
Videos/Video 14 - 22-12 11h36 (WA0151).mp4	3965414	a3a83aec2df698e9357adeb0f4de27ac
Videos/Video 15 - 22-12 11h40 (WA0162).mp4	1170536	098abc7edeb371722637cd904f6cbbf6
Originais/IMG-20261222-WA0013.jpg	106923	7cdef6c17d3edd688e3f7ed272e1fc32
Originais/IMG-20261222-WA0015.jpg	108166	31b2d1eb638f6fa46133fffd1315eb67
Originais/IMG-20261222-WA0019.jpg	94893	08620536d0356466ba8ccae7584015a6
Originais/IMG-20261222-WA0021.jpg	121780	c3fed0af471305c7747a91de1b064741
Originais/IMG-20261222-WA0026.jpg	104124	60b56337d6f782623765d5f4cba77390
Originais/IMG-20261222-WA0115.jpg	107999	441be47c9e5a1a3ac31ab12e7dea5f8c
Originais/IMG-20261222-WA0117.jpg	109807	24d468fb18c7af5d06ebcc4b65d82013
Originais/IMG-20261222-WA0123.jpg	103874	2b7892499d37f8ddaf5d9288dc1600ca
Originais/IMG-20261222-WA0126.jpg	132001	ba6fd72bcd0eda590193c0401d06cbf7
Originais/IMG-20261222-WA0128.jpg	149549	3daf0f95954bb868e216b665934c35e1
Originais/IMG-20261222-WA0130.jpg	110314	8cafb80ad3ae11ecc86e44e255b0f802
Originais/IMG-20261222-WA0132.jpg	48097	edc5b93e03fcb5fd44ce10727b83a99f
Originais/IMG-20261222-WA0134.jpg	82060	6f043f7172ed47ab2c7080b90b22d15b
Originais/IMG-20261222-WA0138.jpg	103188	7a90ddbab5a25ad3fa1a1f3c9ae33101
Originais/IMG-20261222-WA0141.jpg	133275	25947123e14bbd2447282b43115e9d61
Originais/IMG-20261222-WA0143.jpg	107898	5bd6190af94e18b74cd532edc3a2b799
Originais/IMG-20261222-WA0145.jpg	83929	2e19253aa0af5d3a28fe15ea81003f8d
Originais/IMG-20261222-WA0154.jpg	81844	6e01c5db6b9ee392a1a4b03021e52f75
Originais/IMG-20261222-WA0156.jpg	85652	e27d8bfb328572345719ecfd513fe00b
Originais/IMG-20261222-WA0159.jpg	109292	d58faae8a40b423bcdaf617a3cd96e25
Originais/IMG-20261222-WA0164.jpg	111876	1ab84da8e837c5ea0fe75e6f247c7a91
Originais/IMG-20261222-WA0170.jpg	112969	07ed4cb98fd5fa41a06c7ba55e811289
Originais/IMG-20261222-WA0173.jpg	145368	6c9705ea91f6ce3b5039f65fa7d8a7a1
Originais/IMG-20261222-WA0207.jpg	92466	a3c56eafc892e84da9b7fd03f1da5d1b
Originais/IMG-20261222-WA0210.jpg	94012	46542bf6b3d94707a6ddbb56313ff24a
Originais/IMG-20261222-WA0213.jpg	114805	88c33e57fe91c25dda1e42278dc55846
Originais/IMG-20261222-WA0215.jpg	96371	64c0a902c14a11d0a98cd7ad714d964e
Originais/IMG-20261222-WA0217.jpg	85744	a3ff29b698bfe90dcb4bae8c01856dc5
Originais/VID-20261222-WA0011.mp4	7423605	7545ffbfb1093c516270de79470772d8
Originais/VID-20261222-WA0017.mp4	11178404	78717e413ac1611521635d3918247277
Originais/VID-20261222-WA0023.mp4	4074150	50dd50b09043d2eab929d9f472f6e61e
Originais/VID-20261222-WA0028.mp4	8605111	264adc908cb6ec4a7218f3b612d82c3e
Originais/VID-20261222-WA0035.mp4	6084591	7aefc4b0541d1b6e0f6ce3e7d00c751b
Originais/VID-20261222-WA0045.mp4	4584278	8f92344d973ef22dc1ddf07acfc4b025
Originais/VID-20261222-WA0049.mp4	6778342	26639a9f490f1d4dd850c8782485638d
Originais/VID-20261222-WA0057.mp4	11615862	a906f383ca5d25a5b53bc9dacaa5cec1
Originais/VID-20261222-WA0062.mp4	12398914	ab27e569082741d5310438f6dad955a5
Originais/VID-20261222-WA0120.mp4	2597457	7125f4881760e1c5cf746b57268bff9d
Originais/VID-20261222-WA0124.mp4	8748922	7940b9561d05b2b048f7d60ce2cd8291
Originais/VID-20261222-WA0136.mp4	1710711	ecee62aee5f36f731575c58182d2e8b9
Originais/VID-20261222-WA0147.mp4	1667648	5472a14868cd6686c3544e54eca1b249
Originais/VID-20261222-WA0151.mp4	17615954	540ab4dd9759f5d3f5404b7fb4ecf2dc
Originais/VID-20261222-WA0162.mp4	5662034	0563519248b23a1082646032df1b0495
Originais/whatsapp_22-12_feltro.txt	5668	9b6d302c72bef649b12f28a41d731eb5
```

# VENUS BEAUTY — API (Node.js + Express + MongoDB)

Back-end completo do e-commerce VENUS BEAUTY: área do cliente, painel administrativo e regras de negócio.
Este guia segue a ordem em que o projeto foi construído. Cada passo diz **quais arquivos** entram, **para que servem** e **como testar**.

---

## Visão geral da arquitetura

Toda requisição percorre o mesmo caminho:

```
Angular  →  rota  →  middlewares (login? admin? dados válidos?)  →  controller  →  service (regras)  →  model  →  MongoDB
```

| Pasta | Responsabilidade |
|---|---|
| `src/config` | Conexão com o banco |
| `src/models` | Estrutura dos dados (schemas do Mongoose) |
| `src/routes` | Quais URLs existem e quais middlewares cada uma usa |
| `src/middlewares` | Autenticação, autorização, validação, erros, limite de tentativas |
| `src/validators` | Regras de validação de cada formulário |
| `src/controllers` | Recebe a requisição e devolve a resposta |
| `src/services` | Regras de negócio (preços, frete, cupons, estoque, pedidos) |
| `src/utils` | Funções auxiliares |
| `src/seed` | Script para criar o primeiro administrador |

---

## Passo 1 — Instalação e configuração

```bash
npm install
cp .env.example .env      # no Windows: copy .env.example .env
```

Edite o `.env`: `MONGO_URI` (local ou Atlas) e **troque o `JWT_SECRET`** por um texto longo.

| Arquivo | Finalidade |
|---|---|
| `package.json` | Dependências e scripts (`dev`, `start`, `seed:admin`) |
| `.env` | Senhas e configurações fora do código (não vai para o Git) |
| `server.js` | Carrega o `.env`, conecta no banco e sobe o servidor |
| `src/app.js` | Configura o Express: `helmet` (segurança), `cors` (libera o Angular), JSON, rotas e erros |
| `src/config/db.js` | Conexão com o MongoDB |

**Testar:** `npm run dev` e abra `http://localhost:3000/api/health` → `{"status":"ok"}`.

---

## Passo 2 — Base: utilitários e tratamento de erros

Antes das funcionalidades, criamos a "infraestrutura" que todo o resto usa.

| Arquivo | Finalidade |
|---|---|
| `utils/AppError.js` | Erro com status HTTP: `throw new AppError('Produto não encontrado', 404)` |
| `utils/asyncHandler.js` | Evita `try/catch` em todo controller; erros vão para o errorHandler |
| `utils/helpers.js` | `pick` (aceita só campos permitidos), paginação, slug, arredondamento |
| `middlewares/error.middleware.js` | Transforma qualquer erro em `{ "message": "..." }` com o status correto (404, 409 duplicado, 422 validação, 401 token...) |
| `middlewares/validate.middleware.js` | Roda as regras de validação e responde `422` com os erros por campo |

Formato de erro de validação (o Angular pode mostrar cada mensagem embaixo do campo):

```json
{ "message": "Dados inválidos", "errors": [{ "field": "email", "message": "E-mail inválido" }] }
```

---

## Passo 3 — Usuários, cadastro e login (JWT)

| Arquivo | Finalidade |
|---|---|
| `models/User.js` | Nome, e-mail, senha (criptografada com bcrypt), `role` (`customer`/`admin`), telefone, endereço, carrinho e favoritos |
| `utils/generateToken.js` | Gera o token JWT |
| `validators/auth.validator.js` | Regras do cadastro (nome, e-mail, senha com letras e números, **confirmação de senha**) e login |
| `controllers/auth.controller.js` | `register`, `login`, `adminLogin`, `me` |
| `middlewares/rateLimit.middleware.js` | Bloqueia excesso de tentativas de login (força bruta) |
| `routes/auth.routes.js` | Endpoints de autenticação |

Regras de segurança aplicadas:
- O cadastro público **sempre** cria `customer`. Mandar `"role": "admin"` no body não tem efeito.
- A senha nunca volta nas respostas (`select: false` + `toJSON`).
- Login errado responde sempre "E-mail ou senha inválidos", sem revelar se o e-mail existe.

**Testar:**

```bash
curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Maria Silva","email":"maria@email.com","password":"senha123","confirmPassword":"senha123"}'
```

Resposta: `{ "token": "eyJ...", "user": { "_id", "name", "email", "role": "customer" } }`.

---

## Passo 4 — Perfil de administrador e proteção de rotas

| Arquivo | Finalidade |
|---|---|
| `middlewares/auth.middleware.js` | `protect` (exige token válido), `isAdmin` (exige `role: admin`), `optionalAuth` (identifica se houver token) |
| `routes/admin.routes.js` | Todas as rotas `/api/admin/*`. `protect` + `isAdmin` são aplicados **uma única vez** no topo, então nenhuma rota admin fica desprotegida por esquecimento |
| `src/seed/createAdmin.js` | Cria o primeiro administrador |

Não existe rota pública para criar admin. O primeiro admin é criado por script:

```bash
npm run seed:admin     # usa ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD do .env
```

O login do painel usa `POST /api/auth/admin/login`. Se um cliente tentar, recebe **403**.
O perfil é lido do banco a cada requisição (não do token), então tirar o acesso de alguém vale na hora.

| Situação | Resposta |
|---|---|
| Sem token | 401 "Faça login para continuar" |
| Token de cliente em rota admin | 403 "Acesso restrito a administradores" |
| Token expirado | 401 "Sessão expirada" |

---

## Passo 5 — Perfil do cliente e gestão de clientes (admin)

| Arquivo | Finalidade |
|---|---|
| `controllers/user.controller.js` | Cliente: ver/editar perfil e trocar senha. Admin: listar, detalhar (com total gasto) e ativar/desativar clientes |
| `routes/user.routes.js` | `/api/users/me...` |

Cliente desativado não consegue mais fazer login nem usar o token que já tinha.

---

## Passo 6 — Categorias e produtos (catálogo + CRUD admin)

| Arquivo | Finalidade |
|---|---|
| `models/Category.js` | Nome, slug, descrição, imagem, ativa |
| `models/Product.js` | Nome, descrição, marca, categoria, preço, preço promocional, imagens, estoque, vendidos, destaque, ativo. Calcula `finalPrice`, `inStock` e `discountPercent` |
| `validators/catalog.validator.js` | Regras de produto, categoria e estoque |
| `controllers/category.controller.js` | Público: listar ativas. Admin: CRUD (não exclui categoria com produtos) |
| `controllers/product.controller.js` | Público: busca, filtros, ordenação, paginação. Admin: CRUD e controle de estoque |
| `routes/catalog.routes.js` | Rotas públicas `/api/products` e `/api/categories` |

Filtros do catálogo (todos opcionais e combináveis):

```
GET /api/products?search=serum&category=skincare&brand=VENUS%20BEAUTY&minPrice=50&maxPrice=200&featured=true&sort=price_asc&page=1&limit=12
```

`sort`: `newest`, `price_asc`, `price_desc`, `bestsellers`, `name`.
Use `featured=true` nos "Produtos em destaque" da Home.

Controle de estoque (admin):

```
PATCH /api/admin/products/:id/stock   { "operation": "add", "quantity": 20 }    // entrada
                                      { "operation": "remove", "quantity": 2 }  // saída/avaria
                                      { "operation": "set", "quantity": 50 }    // inventário
```

**Testar** (com o token do admin):

```bash
curl -X POST http://localhost:3000/api/admin/categories -H "Authorization: Bearer TOKEN_ADMIN" \
  -H "Content-Type: application/json" -d '{"name":"Skincare"}'

curl -X POST http://localhost:3000/api/admin/products -H "Authorization: Bearer TOKEN_ADMIN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Sérum Vitamina C","description":"Sérum antioxidante para uniformizar o tom da pele","category":"ID_DA_CATEGORIA","price":129.9,"promotionalPrice":99.9,"stock":30,"images":["assets/produtos/serum.jpg"],"featured":true}'
```

---

## Passo 7 — Carrinho e favoritos

| Arquivo | Finalidade |
|---|---|
| `services/pricing.service.js` | Frete (grátis acima de `FREE_SHIPPING_MIN`, senão `SHIPPING_FLAT`), desconto e total |
| `services/cart.service.js` | Monta o carrinho com preços **atuais** do banco, subtotal, frete, total e avisos de estoque |
| `controllers/cart.controller.js` | Adicionar, alterar quantidade, remover, limpar |
| `controllers/favorite.controller.js` | Listar, adicionar, remover (sem duplicar) |
| `routes/shop.routes.js` | `/api/cart`, `/api/favorites`, `/api/coupons/validate`, `/api/orders` |

O carrinho fica salvo no banco, então o cliente encontra os mesmos itens em outro dispositivo.
Toda operação devolve o carrinho completo, pronto para a tela:

```json
{
  "items": [{ "product": { "_id": "...", "name": "Sérum Vitamina C", "image": "...", "stock": 30 },
              "quantity": 2, "unitPrice": 99.9, "subtotal": 199.8, "available": true }],
  "itemsCount": 2, "subtotal": 199.8, "discount": 0, "shippingCost": 0, "total": 199.8,
  "coupon": null, "warnings": []
}
```

Não é possível colocar no carrinho mais unidades do que há em estoque.

---

## Passo 8 — Cupons de desconto

| Arquivo | Finalidade |
|---|---|
| `models/Coupon.js` | Código, tipo (`percentage`/`fixed`), valor, pedido mínimo, desconto máximo, validade, limite de usos, usos |
| `controllers/coupon.controller.js` | Cliente: prévia do desconto no carrinho. Admin: CRUD |

```json
POST /api/admin/coupons
{ "code": "VENUS10", "discountType": "percentage", "value": 10, "minOrderValue": 100, "maxDiscount": 50, "expiresAt": "2026-12-31", "usageLimit": 200 }
```

No carrinho, o cliente digita o cupom e o front chama `POST /api/coupons/validate { "code": "VENUS10" }`. A resposta é o carrinho já com `discount` e `total` recalculados, ou um erro como "Este cupom expirou".

---

## Passo 9 — Pedidos (checkout)

| Arquivo | Finalidade |
|---|---|
| `models/Order.js` | Número do pedido, itens (cópia de nome/preço no momento da compra), valores, cupom, endereço, pagamento, status e histórico |
| `services/order.service.js` | Checkout, baixa de estoque, uso do cupom, mudança de status, devolução de estoque no cancelamento |
| `controllers/order.controller.js` | Cliente: finalizar, listar, ver, cancelar. Admin: listar com filtros, ver, mudar status |

O checkout usa o **carrinho salvo no servidor**. O front envia só endereço, pagamento e cupom:

```json
POST /api/orders
{
  "paymentMethod": "pix",
  "couponCode": "VENUS10",
  "shippingAddress": { "street": "Rua das Flores", "number": "100", "neighborhood": "Centro",
                       "city": "São Paulo", "state": "SP", "zipCode": "01001-000" }
}
```

Regras de negócio garantidas:
1. **Preços e totais calculados no servidor**. Valores enviados pelo navegador são ignorados.
2. **Estoque descontado de forma atômica**: dois clientes comprando a última unidade ao mesmo tempo não geram estoque negativo.
3. Se qualquer item falhar, o estoque já descontado é devolvido.
4. O cupom só é consumido se o pedido for criado.
5. Carrinho é esvaziado após o pedido.

Fluxo de status permitido:

```
pendente → pago → enviado → entregue
    ↓        ↓
 cancelado  cancelado
```

- Cliente só cancela pedido **pendente**.
- Cancelar devolve os produtos ao estoque e libera o uso do cupom.
- Cada mudança fica registrada em `statusHistory` (útil para a tela "Acompanhar pedido").

`paymentMethod`: `pix`, `cartao_credito`, `boleto`. A confirmação de pagamento é manual pelo admin (`pendente → pago`). Integrar um gateway (Mercado Pago, Stripe...) seria um passo futuro.

---

## Passo 10 — Feedbacks

| Arquivo | Finalidade |
|---|---|
| `models/Feedback.js` | Nome, e-mail, tipo (`opiniao`, `sugestao`, `avaliacao`, `reclamacao`), nota 1–5, mensagem, lido |
| `controllers/feedback.controller.js` | Envio (logado ou visitante) e gestão pelo admin (filtrar, marcar como lido, excluir, média das notas) |
| `routes/feedback.routes.js` | `POST /api/feedbacks` |

Logado: nome e e-mail vêm da conta. Visitante: precisa enviar `name` e `email`.

---

## Passo 11 — Dashboard e relatórios (admin)

| Arquivo | Finalidade |
|---|---|
| `controllers/dashboard.controller.js` | Resumo da loja e relatórios com *aggregation* do MongoDB |

- `GET /api/admin/dashboard`: clientes, produtos, pedidos por status, faturamento total e do mês, ticket médio, produtos com estoque baixo, últimos pedidos, feedbacks não lidos.
- `GET /api/admin/reports/sales?from=2026-11-01&to=2026-11-30&groupBy=day`: faturamento por dia ou mês (`groupBy=month`), pronto para gráfico.
- `GET /api/admin/reports/top-products?from=...&to=...&limit=10`: mais vendidos.

Só entram no faturamento pedidos `pago`, `enviado` ou `entregue`.

---

## Referência de endpoints

Legenda: 🌐 público · 👤 cliente logado · 🔒 admin

### Autenticação e perfil
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/auth/register` | 🌐 | Cadastro (`name`, `email`, `password`, `confirmPassword`) |
| POST | `/api/auth/login` | 🌐 | Login do cliente |
| POST | `/api/auth/admin/login` | 🌐 | Login do painel (só admin) |
| GET | `/api/auth/me` | 👤 | Usuário do token |
| GET | `/api/users/me` | 👤 | Ver perfil |
| PUT | `/api/users/me` | 👤 | Editar nome, telefone, endereço |
| PATCH | `/api/users/me/password` | 👤 | Trocar senha |

### Catálogo
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/products` | 🌐 | Catálogo com busca, filtros, ordenação e paginação |
| GET | `/api/products/brands` | 🌐 | Marcas disponíveis (filtro) |
| GET | `/api/products/:idOuSlug` | 🌐 | Detalhes do produto |
| GET | `/api/categories` | 🌐 | Categorias ativas |
| GET | `/api/categories/:idOuSlug` | 🌐 | Uma categoria |

### Compras
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/cart` | 👤 | Carrinho calculado |
| POST | `/api/cart/items` | 👤 | Adicionar (`productId`, `quantity`) |
| PATCH | `/api/cart/items/:productId` | 👤 | Alterar quantidade |
| DELETE | `/api/cart/items/:productId` | 👤 | Remover item |
| DELETE | `/api/cart` | 👤 | Esvaziar |
| GET | `/api/favorites` | 👤 | Favoritos (produtos completos) |
| GET | `/api/favorites/ids` | 👤 | Só os ids (marcar corações no catálogo) |
| POST | `/api/favorites/:productId` | 👤 | Favoritar |
| DELETE | `/api/favorites/:productId` | 👤 | Desfavoritar |
| POST | `/api/coupons/validate` | 👤 | Prévia do cupom no carrinho |
| POST | `/api/orders` | 👤 | Finalizar compra |
| GET | `/api/orders` | 👤 | Meus pedidos |
| GET | `/api/orders/:id` | 👤 | Detalhe do pedido |
| PATCH | `/api/orders/:id/cancel` | 👤 | Cancelar (se pendente) |
| POST | `/api/feedbacks` | 🌐/👤 | Enviar feedback |

### Painel administrativo (todas 🔒)
| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/admin/dashboard` | Resumo da loja |
| GET | `/api/admin/reports/sales` | Faturamento por período |
| GET | `/api/admin/reports/top-products` | Mais vendidos |
| GET/POST | `/api/admin/products` | Listar (inclui inativos, `lowStock=true`) / criar |
| GET/PUT/DELETE | `/api/admin/products/:id` | Ver / editar / excluir |
| PATCH | `/api/admin/products/:id/stock` | Ajustar estoque |
| GET/POST | `/api/admin/categories` | Listar (com nº de produtos) / criar |
| PUT/DELETE | `/api/admin/categories/:id` | Editar / excluir |
| GET | `/api/admin/orders` | Listar (`status`, `search`, `from`, `to`) |
| GET | `/api/admin/orders/:id` | Detalhe |
| PATCH | `/api/admin/orders/:id/status` | Mudar status (`status`, `note`) |
| GET | `/api/admin/customers` | Listar clientes (`search`, `active`) |
| GET | `/api/admin/customers/:id` | Cliente + total gasto + pedidos |
| PATCH | `/api/admin/customers/:id/status` | Ativar/desativar (`active`) |
| GET/POST | `/api/admin/coupons` | Listar / criar |
| PUT/DELETE | `/api/admin/coupons/:id` | Editar / excluir |
| GET | `/api/admin/feedbacks` | Listar (`read`, `type`) + média de notas |
| PATCH | `/api/admin/feedbacks/:id/read` | Marcar como lido |
| DELETE | `/api/admin/feedbacks/:id` | Excluir |

Listas paginadas respondem `{ "data": [...], "pagination": { "total", "page", "limit", "totalPages" } }`.

---

## Passo 12 — Integração com o Angular

O front existente só precisa de três adições; os componentes continuam iguais e passam a chamar os services.

**1. URL da API** em `src/environments/environment.ts`:

```ts
export const environment = { production: false, apiUrl: 'http://localhost:3000/api' };
```

**2. Interceptor** que envia o token em toda requisição (`src/app/core/auth.interceptor.ts`):

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('token');
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
};
```

Registre em `app.config.ts`:

```ts
provideHttpClient(withInterceptors([authInterceptor]))
```

**3. Services**. Exemplo de `AuthService` e `ProductService`:

```ts
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = `${environment.apiUrl}/auth`;
  constructor(private http: HttpClient) {}

  login(email: string, password: string) {
    return this.http.post<{ token: string; user: any }>(`${this.api}/login`, { email, password })
      .pipe(tap(res => { localStorage.setItem('token', res.token); localStorage.setItem('user', JSON.stringify(res.user)); }));
  }
  register(data: { name: string; email: string; password: string; confirmPassword: string }) {
    return this.http.post<{ token: string; user: any }>(`${this.api}/register`, data);
  }
  adminLogin(email: string, password: string) {
    return this.http.post<{ token: string; user: any }>(`${this.api}/admin/login`, { email, password });
  }
  isAdmin() { return JSON.parse(localStorage.getItem('user') || '{}').role === 'admin'; }
  logout() { localStorage.removeItem('token'); localStorage.removeItem('user'); }
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private api = `${environment.apiUrl}/products`;
  constructor(private http: HttpClient) {}
  list(filters: Record<string, any> = {}) { return this.http.get<any>(this.api, { params: filters }); }
  get(idOrSlug: string) { return this.http.get<any>(`${this.api}/${idOrSlug}`); }
}
```

Um *guard* no Angular (`isAdmin()`) esconde as telas do painel, mas **quem realmente protege é o back-end**: mesmo que alguém burle o guard, a API responde 403.

---

## Próximos passos opcionais

- Upload de imagens dos produtos com `multer` (hoje o produto recebe caminhos/URLs de imagem).
- Integração com gateway de pagamento e confirmação automática via webhook.
- Recuperação de senha por e-mail.
- Testes automatizados com Jest + Supertest.

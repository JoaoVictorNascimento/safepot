---
name: Fase 7 Enterprise Mode
overview: "Plano completo da Fase 7 (Enterprise Mode): batching no core, slices/domínios, computed reativo, async actions padrão, effects com lifecycle, dependency graph robusto (deps explícitas, ordem topológica, detecção de ciclos) e API unificada defineStore — sobre a base das Fases 5–6."
todos:
  - id: task-1-batch
    content: "Task 1: batch no core (transactional setState)"
    status: in_progress
  - id: task-3-graph
    content: "Task 3: dependency graph (topo sort + ciclos)"
    status: pending
  - id: task-2-slices
    content: "Task 2: createSlice + combineSlices"
    status: pending
  - id: task-4-computed
    content: "Task 4: computed reativo integrado ao graph"
    status: pending
  - id: task-5-async
    content: "Task 5: asyncAction padrão"
    status: pending
  - id: task-6-effects
    content: "Task 6: effects runner com deps"
    status: pending
  - id: task-7-define-store
    content: "Task 7: defineStore + exports + demo"
    status: pending
isProject: false
---

# Implementation Plan: Fase 7 — Enterprise Mode (Safepot)

## Overview

A [Fase 7 do roadmap](knowledge/Roadmap%20Safepot.md) é o diferencial enterprise: **slices/domínios**, **computed**, **effects**, **async actions**, **transactions/batching** e **dependency graph**. A base atual ([`create`](src/api/create.ts), [`createStore`](src/core/createStore.ts), [middlewares](src/middleware/)) permanece; a Fase 7 adiciona o módulo `src/enterprise/` e estende o core com **batching**.

**Escopo confirmado:** entrega **completa** dos 6 itens, incluindo dependency graph com ordem topológica e detecção de ciclos.

## Baseline pós-Fase 6

| Capacidade | Situação |
|------------|----------|
| Store vanilla + React bound | `create` / `createStore` / `bindStore` |
| Middlewares | `logger`, `persist`, `devtools`, `pipeStore` |
| Múltiplas stores | Já possível (`authStore`, `cartStore` separados) |
| Batching | **Não existe** — cada `setState` notifica listeners |
| Slices tipados | Manual (`...sliceA(...a), ...sliceB(...a)`) |
| Computed / effects / deps | **Não existe** |

## Architecture Decisions

1. **Batching no core** — `batch(fn)` em [`createStore.ts`](src/core/createStore.ts) adia notificações até o fim do callback; base para transactions.
2. **Módulo `src/enterprise/`** — Features enterprise isoladas; export via [`src/index.ts`](src/index.ts) (ou subpath `./enterprise` se bundle crescer).
3. **`defineStore` como API unificada** — Orquestra slices + computed + effects + async; `create` permanece para casos simples.
4. **Slices** — `createSlice` + `combineSlices` com inferência de tipos (interseção de slices); domínios separados continuam como `create(slice)` por módulo.
5. **Computed** — Valores derivados registrados no graph; atualizam quando deps mudam; não persistem por default (`partialize` enterprise ignora keys `_computed`).
6. **Async actions** — Helper `asyncAction` com contrato fixo: `{ status, data, error }` por action ou namespace.
7. **Effects** — Registrados com `deps` explícitas; executor reativo via dependency graph.
8. **Dependency graph** — Grafo dirigido sobre keys do state; topological sort para ordem de execução; throw em ciclos no registro (fail fast).
9. **Integração middleware** — `defineStore` retorna `UseBoundStore`; composição: `persist(logger(defineStore({...})))`.

```mermaid
flowchart TB
  subgraph core [Core]
    batch[batch in createStore]
  end
  subgraph enterprise [Enterprise]
    slices[combineSlices]
    computed[computed registry]
    async[asyncAction]
    effects[effects runner]
    graph[dependencyGraph]
    define[defineStore]
  end
  define --> slices
  define --> computed
  define --> async
  define --> effects
  computed --> graph
  effects --> graph
  graph --> batch
  slices --> create
  define --> create
```

---

## API alvo (contrato)

```typescript
// Domínios separados (já suportado + helper)
export const authStore = create(authSlice);
export const cartStore = create(cartSlice);

// Store combinada enterprise
export const useAppStore = defineStore({
  slices: { auth: authSlice, cart: cartSlice },
  computed: {
    fullName: (get) => `${get().auth.firstName} ${get().auth.lastName}`,
  },
  effects: {
    fetchUser: {
      deps: (s) => [s.auth.userId],
      run: async (get, set) => { /* ... */ },
    },
  },
  actions: {
    loadCart: asyncAction(async (get) => {
      return await api.loadCart(get().cart.id);
    }),
  },
});

// Composição com middleware (Fase 6)
persist(logger(useAppStore), { name: "app" }); // se defineStore retornar store
```

`defineStore` retorna `UseBoundStore<CombinedState>` com meta opcional de async (`_async` namespace ou keys tipadas).

---

## Task List

### Phase 1: Batching / Transactions (core)

#### Task 1: Implementar `batch` no core

**Description:** Adicionar flag de batching em `createStoreFromState` / `createStoreFromCreator`. `batch(() => { set(...); set(...); })` emite **uma** notificação ao final. Exportar `batch` de [`src/core/createStore.ts`](src/core/createStore.ts).

**Acceptance criteria:**
- [ ] Múltiplos `setState` dentro de `batch` → 1 chamada de listener
- [ ] `getState` dentro de `batch` vê updates intermediários
- [ ] Batches aninhados flatten (um notify no outermost)
- [ ] Testes em `src/core/batch.test.ts`

**Verification:** `npm test -- batch`  
**Dependencies:** None  
**Scope:** Medium

**Checkpoint:** `feat(core): add batch for transactional setState updates`

---

### Phase 2: Slices / Domains

#### Task 2: `createSlice` e `combineSlices`

**Description:** Em `src/enterprise/slices.ts`:
- `createSlice<Slice>(fn: StateCreator<Slice>): SliceCreator<Slice>` (marker tipado)
- `combineSlices(...slices): StateCreator<Combined>` com interseção de tipos

Suportar `create(combineSlices(authSlice, cartSlice))` e `defineStore({ slices: { auth, cart } })`.

**Acceptance criteria:**
- [ ] Slices isolados em arquivos combinam sem casts manuais
- [ ] Actions de um slice acessam `get()` do estado combinado
- [ ] Type tests: `Combined = AuthSlice & CartSlice`
- [ ] Doc: padrão `authStore` / `cartStore` separados vs store combinada

**Verification:** `npm test -- slices`  
**Dependencies:** Task 1 (opcional, mas batch útil em slices cross-update)  
**Scope:** Medium

---

### Phase 3: Dependency Graph (fundação reativa)

#### Task 3: Motor de dependency graph

**Description:** `src/enterprise/dependencyGraph.ts`:
- Registrar nós (`computed`, `effect`) com `deps: (state) => unknown[]` ou paths `['auth.userId']`
- Resolver valores de dep via `getState`
- **Topological sort** para ordem de execução
- **Detecção de ciclos** (DFS) — throw `CircularDependencyError` no registro
- API: `graph.subscribe(listener)` quando deps mudam (shallow compare deps)

**Acceptance criteria:**
- [ ] Ciclo `A → B → A` falha no setup com mensagem clara
- [ ] Ordem topológica respeitada em cadeia `A → B → C`
- [ ] Mudança de dep dispara apenas nós downstream
- [ ] Testes unitários isolados do graph (sem React)

**Verification:** `npm test -- dependencyGraph`  
**Dependencies:** Task 1  
**Scope:** Large (5–8 arquivos lógicos, 1–2 arquivos físicos)

**Checkpoint:** `feat(enterprise): add dependency graph with cycle detection`

---

### Phase 4: Computed state

#### Task 4: Helper `computed` + integração no graph

**Description:** `src/enterprise/computed.ts`:
- `computed(getter, { key, deps? })` registra derivado
- Atualiza via `batch` quando deps mudam
- Getter exposto no state (ex.: `fullName`) ou namespace `_computed.fullName`
- Não incluir em `persist` default (documentar `partialize`)

**Acceptance criteria:**
- [ ] `fullName` atualiza quando `firstName` ou `lastName` mudam
- [ ] Sem loop infinito (computed não dispara a si mesmo)
- [ ] Integrado ao graph (Task 3)
- [ ] Type tests para retorno inferido

**Verification:** `npm test -- computed`  
**Dependencies:** Task 3  
**Scope:** Medium

---

### Phase 5: Async actions padrão

#### Task 5: Helper `asyncAction`

**Description:** `src/enterprise/asyncAction.ts`:
- Wrapper que retorna função async com estados `idle | loading | success | error`
- Atualiza slice de meta (`_async.loadCart`) ou keys configuráveis
- Integra com `batch` para updates atômicos de status + data
- Tratamento de erro tipado (`error: unknown`)

**Acceptance criteria:**
- [ ] Action async seta `loading` antes e `success`/`error` depois
- [ ] Chamadas concorrentes: última vence ou cancelamento documentado (escolher uma política e testar)
- [ ] Compatível com slices combinados
- [ ] Testes com mock API

**Verification:** `npm test -- asyncAction`  
**Dependencies:** Task 1, Task 2  
**Scope:** Medium

---

### Phase 6: Effects

#### Task 6: Runner de effects com deps

**Description:** `src/enterprise/effects.ts`:
- `effects` em `defineStore`: `{ name: { deps, run } }`
- `run` executado na ordem do graph quando deps mudam
- Execução inicial (`fireImmediately`) configurável
- Cleanup opcional (`teardown`) em re-run
- Effects async suportados; erros capturados (log + meta, não crash silencioso)

**Acceptance criteria:**
- [ ] `fetchUser` dispara quando `userId` muda
- [ ] Não dispara se deps shallow-equal
- [ ] `teardown` chamado antes de re-run
- [ ] Testes com timers/mock async

**Verification:** `npm test -- effects`  
**Dependencies:** Task 3, Task 5  
**Scope:** Medium–Large

---

### Phase 7: `defineStore` + integração pública

#### Task 7: API `defineStore` e exports

**Description:** `src/enterprise/defineStore.ts` orquestra slices → `create(combined)` → registra computed/effects → retorna `UseBoundStore`. Exportar tudo em [`src/index.ts`](src/index.ts). Demo em [`examples/demo`](examples/demo/) com store enterprise mínima (auth + cart mock). Type tests em `src/enterprise/enterprise.type.test.ts`.

**Acceptance criteria:**
- [ ] Exemplo roadmap funciona end-to-end
- [ ] `persist(logger(defineStore(...)))` compõe com Fase 6
- [ ] `npm run typecheck && npm test && npm run build` verdes
- [ ] README inline (TSDoc) em `defineStore`

**Verification:** suite completa + smoke exports  
**Dependencies:** Tasks 2–6  
**Scope:** Medium

**Checkpoint Fase 7 completa**

---

## Ordem de implementação

1. Task 1 (batch)  
2. Task 3 (graph) — em paralelo conceitual com Task 2, mas graph antes de computed/effects  
3. Task 2 (slices)  
4. Task 4 (computed)  
5. Task 5 (asyncAction)  
6. Task 6 (effects)  
7. Task 7 (defineStore + exports + demo)

```mermaid
flowchart TD
  T1[Task1 batch]
  T3[Task3 dependencyGraph]
  T2[Task2 slices]
  T4[Task4 computed]
  T5[Task5 asyncAction]
  T6[Task6 effects]
  T7[Task7 defineStore]
  T1 --> T3
  T1 --> T2
  T3 --> T4
  T3 --> T6
  T2 --> T5
  T5 --> T6
  T2 --> T7
  T4 --> T7
  T6 --> T7
```

---

## Commits sugeridos (granulares)

| Após | Mensagem |
|------|----------|
| Task 1 | `feat(core): add batch for transactional setState updates` |
| Task 3 | `feat(enterprise): add dependency graph with cycle detection` |
| Task 2 | `feat(enterprise): add createSlice and combineSlices` |
| Task 4 | `feat(enterprise): add reactive computed state` |
| Task 5 | `feat(enterprise): add standard asyncAction helper` |
| Task 6 | `feat(enterprise): add effects runner with dependency deps` |
| Task 7 | `feat(enterprise): add defineStore and public exports` |

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Loops computed ↔ effect | Alto | Graph com cycle detection; updates via `batch` |
| Race em async actions | Médio | Política documentada + testes de concorrência |
| Bundle size | Médio | Módulo `enterprise` tree-shakeable; sem deps externas |
| Persist de computed | Médio | Excluir por default; `partialize` docs |
| Complexidade de tipos `defineStore` | Alto | Type tests incrementais; slices separados como fallback |
| Performance graph grande | Médio | Dep shallow compare; topological cache |

## Fora de escopo (Fase 7)

- Selector memoization (Fase 8)
- Immer / structural sharing
- SSR hydration de effects
- CI pipeline (recomendado pós-fase)

## Skills de referência

- [planning-and-task-breakdown](skills/planning-and-task-breakdown/SKILL.md)
- [api-and-interface-design](skills/api-and-interface-design/SKILL.md)
- [incremental-implementation](skills/incremental-implementation/SKILL.md)
- [test-driven-development](skills/test-driven-development/SKILL.md)
- [git-workflow-and-versioning](skills/git-workflow-and-versioning/SKILL.md)

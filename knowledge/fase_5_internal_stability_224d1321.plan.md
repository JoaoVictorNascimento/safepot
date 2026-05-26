---
name: Fase 5 Internal Stability
overview: "Plano da Fase 5 (Internal Stability) do Safepot: eliminar o hack `createStore({} as TState)`, reforçar inferência TypeScript com overloads curried e não-curried, e consolidar dual package ESM/CJS — com fundação de tsconfig/testes para verificação contínua."
todos:
  - id: task-1-foundation
    content: "Task 1: tsconfig raiz + Vitest + scripts typecheck/test"
    status: pending
  - id: task-2-state-creator
    content: "Task 2: StateCreator + createStore(initializer) no core"
    status: pending
  - id: task-3-create-refactor
    content: "Task 3: Refatorar create.ts — remover {} as TState"
    status: pending
  - id: task-4-curried-overloads
    content: "Task 4: Overloads create<T>()(fn) + create<T>(fn)"
    status: pending
  - id: task-5-type-tests
    content: "Task 5: Type tests e edge cases de inferência"
    status: pending
  - id: task-6-exports
    content: "Task 6: package.json exports ESM/CJS + alinhar tsup"
    status: pending
  - id: task-7-smoke-dual
    content: "Task 7: Smoke tests consumo ESM e CJS do dist"
    status: pending
isProject: false
---

# Implementation Plan: Fase 5 — Internal Stability (Safepot)

## Overview

A [Fase 5 do roadmap](knowledge/Roadmap%20Safepot.md) foca em estabilidade interna antes do sistema de middlewares (Fase 6). O maior débito técnico hoje está em [`src/api/create.ts`](src/api/create.ts): `createStore({} as TState)` cria um estado inválido em runtime e força type assertions (`as UseBoundStore`). O plano segue a skill [planning-and-task-breakdown](skills/planning-and-task-breakdown/SKILL.md): fatias verticais, critérios de aceite testáveis, checkpoints e tarefas S/M.

**Decisão confirmada:** manter `create<T>(fn)` e adicionar `create<T>()(fn)` (padrão Zustand, sem breaking change).

## Estado atual (baseline)

| Área | Situação |
|------|----------|
| Inicialização | `create` instancia store vazio + `setState(initialState)` em duas fases |
| Tipos | `UseBoundStore` montado com `as`; sem overload curried |
| Build | [tsup](tsup.config.ts) gera ESM + CJS + `.d.ts` |
| package.json | `main`/`module`/`types` definidos; **sem** campo `exports` |
| Tooling | Script `typecheck` existe, mas **não há `tsconfig.json` na raiz** |
| Testes | Apenas smoke manual [`vanilla-test.ts`](examples/demo/src/tests/vanilla-test.ts); zero testes automatizados na lib |

## Architecture Decisions

1. **Inicialização em uma fase no core** — Adicionar overload de `createStore` que aceita um `StateCreator` (initializer com `set`/`get`), no estilo Zustand vanilla: declarar `let state`, montar `set`/`get`/`subscribe`, depois `state = initializer(set, get)`. Elimina objeto vazio e janela onde `getState()` retorna `{}`.
2. **`create` delega ao core** — [`create.ts`](src/api/create.ts) deixa de chamar `createStore({} as TState)` + `setState(initialState)`; usa o novo caminho com initializer.
3. **API pública dual (curried + direto)** — Overloads em `create` para `create<T>(initializer)` e `create<T>()(initializer)`, espelhando o workaround de inferência do Zustand sem remover a forma atual usada no [demo](examples/demo/src/stores/counterStore.ts).
4. **Tipos exportados explicitamente** — Exportar `StateCreator`, `UseBoundStore` (e eventualmente `ExtractState`) de [`src/index.ts`](src/index.ts) para consumidores e testes de tipo.
5. **Fundação de verificação na Fase 5** — Adicionar `tsconfig.json` raiz + Vitest (ou equivalente leve) agora; Fase 10 expande cobertura, mas estabilidade interna exige gates automatizados (TDD skill + CI skill como referência futura).
6. **Dual package via `exports`** — Completar [`package.json`](package.json) com `exports` condicionais (`import`/`require`/`types`), alinhado ao output do tsup; validar com scripts de smoke ESM e CJS.

```mermaid
flowchart TD
  subgraph foundation [Fundação]
    T1[tsconfig + Vitest + scripts]
  end
  subgraph init [Inicialização]
    T2[StateCreator + createStore overload]
    T3[create sem cast vazio]
  end
  subgraph types [Tipos]
    T4[Overloads curried create]
    T5[Type tests + edge cases]
  end
  subgraph pkg [Package]
    T6[exports ESM/CJS]
    T7[Smoke dual consumer]
  end
  T1 --> T2 --> T3 --> T4 --> T5
  T1 --> T6 --> T7
  T3 --> T7
```

---

## Task List

### Phase 1: Fundação (pré-requisito)

#### Task 1: Configurar tsconfig e harness de testes na raiz

**Description:** Criar `tsconfig.json` na raiz do pacote (strict, `include: ["src"]`, paths se necessário) para que `npm run typecheck` funcione. Adicionar Vitest com config mínima e script `test` em [`package.json`](package.json).

**Acceptance criteria:**
- [ ] `npm run typecheck` passa sem erros no código atual
- [ ] `npm test` executa (mesmo que com suite inicial vazia ou 1 smoke test)
- [ ] `src/` compilável isoladamente da pasta `examples/demo`

**Verification:**
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`

**Dependencies:** None

**Files likely touched:**
- `tsconfig.json` (novo)
- `package.json`, `package-lock.json`
- `vitest.config.ts` (novo)

**Estimated scope:** Medium (3-5 arquivos)

---

### Phase 2: Inicialização do `create` (débito técnico principal)

#### Task 2: Introduzir `StateCreator` e overload de `createStore` com initializer

**Description:** Em [`src/core/createStore.ts`](src/core/createStore.ts), definir `StateCreator<TState>` e overload `createStore(initializer: StateCreator<TState>): Store<TState>`. Implementação: `let state: TState`; construir API `setState`/`getState`/`subscribe`; atribuir `state = initializer(setState, getState)` uma única vez na criação. Manter overload existente `createStore(initialState: TState)` para uso vanilla direto.

**Acceptance criteria:**
- [ ] Nenhum `as TState` ou `{}` fake no caminho do initializer
- [ ] `getState()` após criação retorna o objeto completo do initializer (incluindo actions)
- [ ] Overload com objeto inicial continua funcionando para API vanilla
- [ ] Teste unitário: store criado via initializer tem estado correto; `set`/`get` no initializer veem estado coerente

**Verification:**
- [ ] `npm test -- createStore` (ou filtro equivalente)
- [ ] `npm run typecheck`

**Dependencies:** Task 1

**Files likely touched:**
- `src/core/createStore.ts`
- `src/core/createStore.test.ts` (novo)
- `src/index.ts` (export do tipo)

**Estimated scope:** Medium

---

#### Task 3: Refatorar `create` para usar `createStore` com initializer

**Description:** Atualizar [`src/api/create.ts`](src/api/create.ts) para `const store = createStore(initializer)` (ou factory interna equivalente), removendo `createStore({} as TState)` e o `setState(initialState)` em segunda etapa. Reduzir casts: tipar retorno de `createStoreHook` para compor `UseBoundStore` sem `as UseBoundStore` quando possível.

**Acceptance criteria:**
- [ ] Zero ocorrências de `{} as TState` no repositório
- [ ] `useStore.getState` / `setState` / `subscribe` anexados como hoje
- [ ] [`vanilla-test.ts`](examples/demo/src/tests/vanilla-test.ts) e demo Counter continuam funcionando após `npm run build`
- [ ] Comportamento de `set` parcial e bail-out (`hasStateChanged`) inalterado

**Verification:**
- [ ] `npm run build`
- [ ] `npm run vanilla-test` (após build)
- [ ] `npm test`

**Dependencies:** Task 2

**Files likely touched:**
- `src/api/create.ts`
- `src/api/create.test.ts` (novo, smoke do bound store)

**Estimated scope:** Small (1-2 arquivos)

**Checkpoint: Inicialização**
- [ ] Tests pass, build clean
- [ ] Demo smoke OK
- [ ] Commit atômico sugerido: `fix(core): initialize store from StateCreator without empty cast`

---

### Phase 3: Inferência de tipos

#### Task 4: Overloads curried em `create` (`create<T>()` + `create<T>`)

**Description:** Implementar overloads em [`src/api/create.ts`](src/api/create.ts):
- `create<TState>(initializer): UseBoundStore<TState>` (existente)
- `create<TState>(): (initializer: CreateState<TState>) => UseBoundStore<TState>` (novo)

Garantir que `createStoreHook` + `UseBoundStore` preservem overloads de selector (`()` vs `(selector, equalityFn?)`). Atualizar [`counterStore.ts`](examples/demo/src/stores/counterStore.ts) com comentário ou exemplo opcional da forma curried (não obrigatório migrar).

**Acceptance criteria:**
- [ ] `create<CounterStore>()((set) => ({...}))` compila sem erro
- [ ] `create<CounterStore>((set) => ({...}))` continua compilando
- [ ] `useStore(selector)` infere `TSelected` corretamente
- [ ] `getState`/`setState` tipados com `TState` em ambas as formas

**Verification:**
- [ ] `npm run typecheck`
- [ ] Type tests (Task 5)

**Dependencies:** Task 3

**Files likely touched:**
- `src/api/create.ts`
- `src/index.ts`
- `examples/demo/src/stores/counterStore.ts` (opcional, documentação por exemplo)

**Estimated scope:** Medium

---

#### Task 5: Type tests e edge cases de inferência

**Description:** Adicionar testes de tipo com `expect-type` (Vitest) ou `tstyche` em arquivos `*.test-d.ts` / `*.type.test.ts`. Cobrir edge cases do roadmap:

| Caso | Expectativa |
|------|-------------|
| Store com actions (`increment: () => void`) | `getState()` inclui actions no tipo |
| Selector retorna primitivo | Hook retorna `number`/`string`, não `TState` |
| Selector + `shallow` | Segundo parâmetro aceita `EqualityFn` |
| `set` com updater function | `state` no callback tipado como `TState` |
| Estado aninhado (objeto dentro de objeto) | Sem regressão em `Partial` merge |

**Acceptance criteria:**
- [ ] Suite de type tests falha se overloads regredirem
- [ ] Pelo menos 5 casos documentados acima cobertos
- [ ] Nenhum `@ts-expect-error` desnecessário no código de produção

**Verification:**
- [ ] `npm test`
- [ ] `npm run typecheck`

**Dependencies:** Task 4

**Files likely touched:**
- `src/api/create.type.test.ts` (novo)
- `src/react/createStoreHook.type.test.ts` (novo, se necessário)

**Estimated scope:** Small–Medium

**Checkpoint: Tipos**
- [ ] Type tests + unit tests verdes
- [ ] Revisão humana: API pública documentada em comentário TSDoc breve em `create`

---

### Phase 4: Exports ESM/CJS

#### Task 6: Estabilizar `package.json` exports e alinhar build

**Description:** Adicionar campo `exports` em [`package.json`](package.json):

```json
"exports": {
  ".": {
    "types": "./dist/index.d.ts",
    "import": "./dist/index.mjs",
    "require": "./dist/index.js"
  }
}
```

Revisar [`tsup.config.ts`](tsup.config.ts): garantir `dts: true`, formatos `esm`/`cjs`, e que entry único [`src/index.ts`](src/index.ts) reexporta API estável. Confirmar `sideEffects: false` permanece correto. Opcional: `typesVersions` só se surgir necessidade.

**Acceptance criteria:**
- [ ] `import { create } from 'safepot'` resolve via `import` condition
- [ ] `const { create } = require('safepot')` resolve via `require` condition
- [ ] Types apontam para `dist/index.d.ts`
- [ ] `npm run build` gera artefatos esperados em `dist/`

**Verification:**
- [ ] `npm run build`
- [ ] Inspeção manual de `dist/index.js`, `dist/index.mjs`, `dist/index.d.ts`

**Dependencies:** Task 1

**Files likely touched:**
- `package.json`
- `tsup.config.ts` (ajustes menores se necessário)

**Estimated scope:** Small

---

#### Task 7: Smoke tests de consumo ESM e CJS

**Description:** Scripts em `scripts/` ou testes Vitest que importam o pacote **built** de `dist/` em dois modos: ESM (`import`) e CJS (`require`), validando `create`, `getState`, `subscribe`. Pode estender o padrão do [`vanilla-test`](examples/demo/src/tests/vanilla-test.ts) para a raiz do pacote.

**Acceptance criteria:**
- [ ] Script `test:exports` (ou integrado em `npm test`) passa em Node 18+
- [ ] Falha clara se `exports` estiver mal configurado
- [ ] Named exports funcionam em ambos os formatos (sem default phantom)

**Verification:**
- [ ] `npm run build && npm run test:exports` (ou equivalente)
- [ ] `npm test` (suite completa)

**Dependencies:** Task 6, Task 3

**Files likely touched:**
- `scripts/smoke-esm.mjs` (novo)
- `scripts/smoke-cjs.cjs` (novo)
- `package.json` (script)

**Estimated scope:** Small–Medium

**Checkpoint: Fase 5 completa**
- [ ] Todos os critérios das Tasks 1–7 atendidos
- [ ] `npm run typecheck && npm test && npm run build` verdes
- [ ] Pronto para Fase 6 (middlewares) com base estável

---

## Ordem de implementação recomendada

1. Task 1 → Task 2 → Task 3 → **Checkpoint inicialização**
2. Task 4 → Task 5 → **Checkpoint tipos**
3. Task 6 → Task 7 → **Checkpoint final**

Tasks 6–7 podem começar após Task 1 em paralelo com 2–5, mas Task 7 depende do build pós-refactor (Task 3).

## Commits sugeridos (git-workflow skill)

| Após | Mensagem sugerida |
|------|-------------------|
| Task 1 | `chore: add root tsconfig and vitest harness` |
| Tasks 2–3 | `fix(core): initialize store from StateCreator` |
| Tasks 4–5 | `feat(api): add curried create overloads and type tests` |
| Tasks 6–7 | `chore(package): stabilize ESM/CJS exports` |

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Dual package hazard (ESM/CJS interop) | Médio | Smoke scripts dedicados; `exports` explícito; não misturar default/named |
| Regressão em `get()` durante initializer | Alto | Teste que chama `get()` dentro do initializer e valida estado |
| Overloads TypeScript complexos | Médio | Type tests na Task 5; manter implementação runtime simples |
| Demo importa `../../../../dist` | Baixo | Rebuild antes de `vanilla-test`; considerar `workspace:` link depois |

## Open Questions

- Nenhuma bloqueante após escolha da API dual (curried + direto).
- **Opcional pós-Fase 5:** CI GitHub Actions (skill `ci-cd-and-automation`) — não está no escopo mínimo do roadmap, mas recomendado logo após Task 7.

## Skills de referência durante execução

- [incremental-implementation](skills/incremental-implementation/SKILL.md) — uma task por sessão/commit
- [test-driven-development](skills/test-driven-development/SKILL.md) — RED/GREEN em Tasks 2, 3, 5, 7
- [api-and-interface-design](skills/api-and-interface-design/SKILL.md) — contratos `StateCreator` / `UseBoundStore`
- [git-workflow-and-versioning](skills/git-workflow-and-versioning/SKILL.md) — commits atômicos por checkpoint

## Fora de escopo (Fase 5)

- Middlewares (persist, logger, devtools) — Fase 6
- Suite de testes completa, README, npm publish — Fase 10
- CI pipeline — recomendado, não obrigatório neste plano

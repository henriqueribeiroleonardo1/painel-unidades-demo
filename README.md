# Painel das Unidades — Demo Multiunidade (Node.js)

Painel web de gestão financeira, produção e conferência mensal para múltiplas unidades operacionais, com gráficos em SVG puro, importação/exportação de planilhas `.xlsx` e backend simplificado em **Node.js + Express**.

## Funcionalidades
- **Visão por unidade e consolidada:** entradas, gastos, sobra, produção e inadimplência.
- **Gráficos SVG sem dependências externas:** área, linhas, barras, cascata, rosca, mapa de blocos e previsão de caixa.
- **Importação e exportação `.xlsx`:** leitura de planilhas com validação linha a linha antes de gravar.
- **Autenticação por sessão:** login com proteção CSRF e persistência local em JSON.

## Como rodar localmente

```bash
cd versao-node
npm install
npm start
```

Acesse `http://localhost:3000` e entre com um dos usuários fictícios de demonstração:
- **Usuário:** `Ana`, `Carlos` ou `Lucas`
- **Senha padrão:** `demo1234` (ou defina `PAINEL_SENHA` no ambiente)



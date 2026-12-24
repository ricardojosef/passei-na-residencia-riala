import { randomBytes } from 'node:crypto'

const TEMAS = ['sepse', 'apendicite aguda', 'bronquiolite', 'pré-eclâmpsia', 'hipertensão arterial', 'depressão', 'vacinação', 'pneumonia']

/** Prova inventada, só para teste. Gabarito: A B C D A B C D. */
export const GABARITO = '1-A 2-B 3-C 4-D 5-A 6-B 7-C 8-D'

/** Um PDF mínimo com texto de verdade. `enchimento`: bytes extras, para simular um arquivo grande. */
export function pdfFicticio(enchimento = 0): Buffer {
  const paginas = [TEMAS.slice(0, 4), TEMAS.slice(4)].map((temas, p) => {
    const linhas = temas.flatMap((tema, i) => [
      `${p * 4 + i + 1}. Pessoa fictícia com quadro de ${tema}. Qual a conduta?`,
      '(A) Primeira opção inventada.',
      '(B) Segunda opção inventada.',
      '(C) Terceira opção inventada.',
      '(D) Quarta opção inventada.',
    ])
    const texto = linhas.map((l) => `(${l.replace(/[()\\]/g, '\\$&')}) Tj T*`).join('\n')
    return `BT /F1 11 Tf 16 TL 50 780 Td\n${texto}\nET`
  })
  const objetos: Buffer[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [4 0 R 6 0 R] /Count 2 >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    ...paginas.flatMap((p, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
      `<< /Length ${Buffer.byteLength(p, 'latin1')} >>\nstream\n${p}\nendstream`,
    ]),
  ].map((s) => Buffer.from(s, 'latin1'))
  if (enchimento) {
    objetos.push(Buffer.concat([Buffer.from(`<< /Length ${enchimento} >>\nstream\n`), randomBytes(enchimento), Buffer.from('\nendstream')]))
  }
  const partes = [Buffer.from('%PDF-1.4\n')]
  const posicoes: number[] = []
  let tamanho = partes[0]!.length
  objetos.forEach((o, i) => {
    const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), o, Buffer.from('\nendobj\n')])
    posicoes.push(tamanho)
    partes.push(b)
    tamanho += b.length
  })
  const xref = posicoes.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')
  const n = objetos.length + 1
  partes.push(Buffer.from(`xref\n0 ${n}\n0000000000 65535 f \n${xref}trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${tamanho}\n%%EOF`))
  return Buffer.concat(partes)
}

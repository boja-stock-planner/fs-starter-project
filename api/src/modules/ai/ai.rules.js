const CONTOH =
  'Ini jawaban contoh. Tanya AI asli akan menjawab memakai data di aplikasi setelah layanan AI tersambung.';
function numbersIn(text) {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((number) =>
    number.replace(/[.,]/g, ''),
  );
}
export function ensureGrounded(answer, context, question) {
  const available = new Set(numbersIn(JSON.stringify(context) + question));
  if (numbersIn(answer.jawaban).every((number) => available.has(number)))
    return answer;
  return { ...answer, status: 'template', jawaban: CONTOH, sumber: [] };
}

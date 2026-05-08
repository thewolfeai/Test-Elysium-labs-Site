// Discriminated result type used as the return shape of every server action.
// Frontend pattern-matches on .ok and (when false) on .code.
//
//   const r = await createBoard({ name: '...' });
//   if (!r.ok) {
//     switch (r.code) {
//       case 'unauthorized':   redirect('/sign-in'); break;
//       case 'no_organization':redirect('/select-org'); break;
//       case 'validation':     setFieldErrors(r.fields); break;
//       case 'not_found':      router.replace('/app'); break;
//       case 'forbidden':      toast('You do not have access'); break;
//       case 'conflict':       toast('Try again'); break;
//       case 'internal':       toast('Something went wrong'); break;
//     }
//     return;
//   }
//   useBoard(r.data);

export type ErrorCode =
  | 'unauthorized'
  | 'no_organization'
  | 'forbidden'
  | 'not_found'
  | 'validation'
  | 'conflict'
  | 'internal';

export type Failure = {
  ok: false;
  code: ErrorCode;
  message: string;
  // Populated only for validation errors. Field path → message.
  fields?: Record<string, string>;
};

export type Success<T> = { ok: true; data: T };

export type Result<T> = Success<T> | Failure;

export const ok = <T>(data: T): Success<T> => ({ ok: true, data });

export const fail = (
  code: ErrorCode,
  message: string,
  fields?: Record<string, string>,
): Failure => ({ ok: false, code, message, ...(fields ? { fields } : {}) });

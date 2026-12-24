type Context = { vendor: string; view: string; sw: boolean; router: boolean; extended: boolean };
export function commandForms(ctx: Context): string[][];
export function resolveCommand(raw:string, ctx:Context): {line?:string;error?:string};
export function completeCommand(raw:string, ctx:Context): {value:string;hint:string;unique?:boolean};

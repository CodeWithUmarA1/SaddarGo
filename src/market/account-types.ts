export type Account = {id:number|string;name:string;email:string;phone:string;area:string;role:'customer'|'partner'};
export class ApiError extends Error{status:number;constructor(message:string,status:number){super(message);this.status=status;}}

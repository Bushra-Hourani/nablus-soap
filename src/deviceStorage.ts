/** Browser implementation; Metro chooses deviceStorage.native.ts on Android/iOS. */
export const deviceStorage={
 getItem(key:string):string|null {return localStorage.getItem(key);},
 setItem(key:string,value:string):void {localStorage.setItem(key,value);},
};

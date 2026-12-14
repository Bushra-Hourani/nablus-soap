import {File,Paths} from 'expo-file-system';
function file(key:string){return new File(Paths.document,`${key.replace(/[^a-zA-Z0-9_-]/g,'_')}.json`);}
export const deviceStorage={
 getItem(key:string):string|null {try{const target=file(key);return target.exists?target.textSync():null;}catch{return null;}},
 setItem(key:string,value:string):void {const target=file(key);if(!target.exists)target.create({intermediates:true});target.write(value);},
};

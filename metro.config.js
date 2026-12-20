const {getDefaultConfig}=require('expo/metro-config');
const config=getDefaultConfig(__dirname);
if(!config.resolver.assetExts.includes('vtt'))config.resolver.assetExts.push('vtt');
if(!config.resolver.assetExts.includes('woff2'))config.resolver.assetExts.push('woff2');
const existing=config.resolver.blockList;
config.resolver.blockList=[...(Array.isArray(existing)?existing:existing?[existing]:[]),/[/\\](backend|\.venv|\.browser-test|artifacts|\.tools)[/\\]/];
module.exports=config;

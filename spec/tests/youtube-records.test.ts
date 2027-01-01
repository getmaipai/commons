import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { ServiceWall } from "../gen/ts/service-wall.js";
import { ApprovedVideo } from "../gen/ts/approved-video.js";
import { PackageManifest } from "../gen/ts/manifest.js";
import { MediaSource } from "../gen/ts/media-source.js";
const SPEC=join(import.meta.dir,".."); const read=(p:string)=>JSON.parse(readFileSync(join(SPEC,p),"utf8"));
const ajv=new Ajv2020({strict:false}); addFormats(ajv); 
describe("YT-SPEC-01",()=>{
 test("service wall vocabulary is exact",()=>{expect(read("vocab/service-wall.json").services).toEqual({youtube:{block_hours:24,probe:false,daily_cap_household:1500,daily_cap_background:400,daily_cap_images:5000,daily_cap_stream_ranges:20000,min_interval_ms:2000,stop_scope:"exit",cap_scope:"household",block_signals:["http_429","captcha","bot_check","sign_in_wall","http_403_fresh_address","three_failures_in_a_row"]}})});
 for(const [schemaName,file,model] of [["service-wall","service-wall.alfred.example.json",ServiceWall],["approved-video","approved-video.astro.example.json",ApprovedVideo]] as const){test(`${schemaName} validates through schema and Zod`,()=>{const schema=read(`schemas/${schemaName}.schema.json`),value=read(`fixtures/records/${file}`); expect(ajv.validate(schema,value)).toBe(true); expect(model.parse(value)).toMatchObject(value); const bad={...value,extra:true}; expect(ajv.validate(schema,bad)).toBe(false); expect(model.safeParse(bad).success).toBe(false)})}
 test("needs budgets are optional but closed and complete",()=>{const validate=ajv.compile(read("schemas/manifest.schema.json").properties.needs); const need={kind:"service",id:"youtube",name:"YouTube",purpose:"video",required:false}; const budget={foreground_per_day:1,background_per_day:2,min_interval_ms:3}; const zod=(n:unknown)=>PackageManifest.shape.needs.safeParse([n]).success; for(const good of [need,{...need,budget}]){expect(validate([good])).toBe(true); expect(zod(good)).toBe(true)} for(const bad of [{foreground_per_day:1},{...budget,x:4},{...budget,min_interval_ms:-1}]){expect(validate([{...need,budget:bad}])).toBe(false); expect(zod({...need,budget:bad})).toBe(false)}});
  test("YouTube keys and media source kinds are registered",()=>{const keys=read("settings/keys.json"); const yt=keys.filter((k:any)=>k.key.startsWith("youtube.")); expect(yt).toHaveLength(13); const restriction=yt.find((k:any)=>k.key==="youtube.restriction"); expect(restriction.band_default).toEqual({child:"approved",teen:"strict",adult:"unfiltered"}); expect(yt.find((k:any)=>k.key==="youtube.allow_unrated").band_default).toEqual({child:false,teen:false,adult:true}); for(const k of ["youtube.person_sponsorblock","youtube.person_dearrow","youtube.person_dislikes"]) expect(yt.find((x:any)=>x.key===k).band_default).toEqual({child:false,teen:true,adult:true}); expect(read("schemas/media-source.schema.json").properties.kind.enum).toContain("channel"); expect(read("schemas/media-source.schema.json").properties.kind.enum).toContain("link"); expect(MediaSource.parse({id:"msrc-alfred1",kind:"channel",scope:"household",label:"Channel",created_at:"2027-01-01T00:00:00Z",hlc:"1:0:node0001",provenance:"person-alfred"}).kind).toBe("channel")});
});

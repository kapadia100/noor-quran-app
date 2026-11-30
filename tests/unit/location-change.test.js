import {describe,it,expect} from 'vitest';
import {distanceKm,locationChanged,shouldUpdateLocation,MOVE_KM} from '../../src/prayer.js';

const KARACHI={lat:24.8607,lng:67.0011,city:'Karachi',country:'Pakistan',tz:'Asia/Karachi'};
const LAHORE={lat:31.5204,lng:74.3587,city:'Lahore',country:'Pakistan',tz:'Asia/Karachi'};
const DUBAI={lat:25.2048,lng:55.2708,city:'Dubai',country:'United Arab Emirates',tz:'Asia/Dubai'};
// ~5 km north of the Karachi pin
const KARACHI_5KM={lat:24.9057,lng:67.0011,city:'Karachi',country:'Pakistan',tz:'Asia/Karachi'};
// ~15 km east of the Karachi pin
const KARACHI_15KM={lat:24.8607,lng:67.149,city:'Karachi',country:'Pakistan',tz:'Asia/Karachi'};

describe('distanceKm',()=>{
 it('is ~0 for the same point',()=>{expect(distanceKm(KARACHI.lat,KARACHI.lng,KARACHI.lat,KARACHI.lng)).toBeCloseTo(0,5)});
 it('Karachi to Lahore is well over 10 km',()=>{const d=distanceKm(KARACHI.lat,KARACHI.lng,LAHORE.lat,LAHORE.lng);expect(d).toBeGreaterThan(800);expect(d).toBeLessThan(1300)});
 it('measures a short north-south shift in Karachi',()=>{const d=distanceKm(KARACHI.lat,KARACHI.lng,KARACHI_5KM.lat,KARACHI_5KM.lng);expect(d).toBeGreaterThan(4);expect(d).toBeLessThan(6)});
 it('measures a 15 km east-west shift',()=>{const d=distanceKm(KARACHI.lat,KARACHI.lng,KARACHI_15KM.lat,KARACHI_15KM.lng);expect(d).toBeGreaterThan(10);expect(d).toBeLessThan(20)});
 it('crosses the antimeridian the short way',()=>{const d=distanceKm(0,179.9,0,-179.9);expect(d).toBeGreaterThan(20);expect(d).toBeLessThan(30)});
});

describe('locationChanged',()=>{
 it('uses a 10 km threshold',()=>expect(MOVE_KM).toBe(10));
 it('same place is unchanged',()=>{const h=locationChanged(KARACHI,KARACHI);expect(h.changed).toBe(false);expect(h.km).toBeCloseTo(0,5)});
 it('a new city more than 10 km away is a change',()=>{const h=locationChanged(KARACHI,LAHORE);expect(h.changed).toBe(true);expect(h.reason).toBe('distance')});
 it('a 15 km move in the same city is a change',()=>{const h=locationChanged(KARACHI,KARACHI_15KM);expect(h.changed).toBe(true);expect(h.reason).toBe('distance')});
 it('a 5 km move in the same city is not a change',()=>{const h=locationChanged(KARACHI,KARACHI_5KM);expect(h.changed).toBe(false);expect(h.km).toBeLessThan(10)});
 it('a different city name within 10 km is a change',()=>{const h=locationChanged(KARACHI,{...KARACHI_5KM,city:'Hyderabad (PK)'});expect(h.changed).toBe(true);expect(h.reason).toBe('city')});
 it('a different country within 10 km is a change',()=>{const h=locationChanged(KARACHI,{...KARACHI_5KM,country:'India'});expect(h.changed).toBe(true);expect(h.reason).toBe('country')});
 it('a different time zone is treated as a place change',()=>{const h=locationChanged(KARACHI,{...KARACHI_5KM,tz:'Asia/Dubai'});expect(h.changed).toBe(true);expect(h.reason).toBe('timezone')});
 it('Karachi to Dubai is a distance change',()=>{const h=locationChanged(KARACHI,DUBAI);expect(h.changed).toBe(true);expect(h.reason).toBe('distance')});
 it('ignores a GPS coordinate label as a city name',()=>{const h=locationChanged({...KARACHI,city:'GPS 24.8607, 67.0011'},{...KARACHI,city:'Karachi'});expect(h.changed).toBe(false)});
 it('ignores missing names (keeps the old place on a small move)',()=>{const h=locationChanged({lat:KARACHI.lat,lng:KARACHI.lng},{lat:KARACHI_5KM.lat,lng:KARACHI_5KM.lng});expect(h.changed).toBe(false)});
 it('treats Hyderabad (PK) and Hyderabad as the same city',()=>{const h=locationChanged({...KARACHI,city:'Hyderabad (PK)'},{...KARACHI,city:'Hyderabad'});expect(h.changed).toBe(false)});
});

describe('shouldUpdateLocation',()=>{
 it('never overrides a city the user picked',()=>{const h=shouldUpdateLocation(KARACHI,LAHORE,{manual:true});expect(h.changed).toBe(false);expect(h.reason).toBe('manual')});
 it('applies the first GPS fix even when still on a preset city nearby',()=>{const h=shouldUpdateLocation(KARACHI,KARACHI_5KM,{src:'city'});expect(h.changed).toBe(true);expect(h.reason).toBe('source')});
 it('in automatic GPS mode only updates on a real place change',()=>{
  expect(shouldUpdateLocation(KARACHI,KARACHI_5KM,{src:'gps'}).changed).toBe(false);
  expect(shouldUpdateLocation(KARACHI,LAHORE,{src:'gps'}).changed).toBe(true)});
});

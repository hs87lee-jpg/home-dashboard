#!/usr/bin/env python3
"""공영주차장 목록 만들기: python3 parking.py 전국주차장정보표준데이터.csv  → parking.json
자료: data.go.kr/data/15012896 (CSV 내려받기, 로그인은 필요 없고 보안문자만). 가족앱 '근처 공영주차장'이 씀
한 줄: [이름, 위도, 경도, 면수, 유형, 요금, 평일, 토요일, 공휴일]  시간은 '' = 운영 안 함, '24' = 종일"""
import csv, datetime, io, json, re, sys


def num(s):
    try: return int(float(re.sub(r'[,\s원분]', '', s or '') or 0))
    except ValueError: return 0


def fee(r):
    if r['요금정보'] == '무료': return '무료'
    t, p, t2, p2, day = (num(r[k]) for k in ('주차기본시간', '주차기본요금', '추가단위시간', '추가단위요금', '1일주차권요금'))
    p, p2, day = (x if x <= 50000 else 0 for x in (p, p2, day))   # 5만 원이 넘는 값은 잘못 적힌 것 (월정기권을 하루 칸에 적는 등)
    out = []
    if t and p and (not p2 or (t, p) == (t2, p2)): out.append(f'{t}분 {p:,}원')
    elif t and t2 and p2: out.append((f'처음 {t}분 {p:,}원' if p else f'처음 {t}분 무료') + f', 이후 {t2}분 {p2:,}원')
    if day: out.append(f'하루 {day:,}원')
    return ('일부 무료 · ' if r['요금정보'] in ('혼합', '유료+무료') else '') + (' · '.join(out) or '유료')


def hours(r, day, a, b):
    a, b = (('0' + x.strip())[-5:] for x in (r[a], r[b]))
    if r['운영요일'] and day not in r['운영요일']: return ''
    if not re.match(r'\d\d:\d\d$', a) or not re.match(r'\d\d:\d\d$', b): return '?'
    return '24' if a <= '00:01' and b in ('23:59', '24:00', '00:00') else f'{a}~{b}'


def rows(text):
    seen, out = set(), []
    for r in csv.DictReader(io.StringIO(text)):
        try: lat, lon = round(float(r['위도']), 5), round(float(r['경도']), 5)
        except ValueError: continue
        name = ' '.join(r['주차장명'].split())
        if r['주차장구분'] != '공영' or not (33 <= lat <= 39 and 124 <= lon <= 132) or re.search('임시 ?폐쇄', r['특기사항']): continue
        if (name, lat, lon) in seen: continue
        seen.add((name, lat, lon))
        out.append([name, lat, lon, num(r['주차구획수']), r['주차장유형'], fee(r),
                    hours(r, '평일', '평일운영시작시각', '평일운영종료시각'), hours(r, '토요일', '토요일운영시작시각', '토요일운영종료시각'),
                    hours(r, '공휴일', '공휴일운영시작시각', '공휴일운영종료시각')])
    return out


if __name__ == '__main__':
    raw = open(sys.argv[1], 'rb').read()
    try: text = raw.decode('utf-8-sig')
    except UnicodeDecodeError: text = raw.decode('cp949', 'replace')
    out = rows(text)
    at = max(d for d in re.findall(r'20\d\d-\d\d-\d\d', text) if d <= str(datetime.date.today()))[:7]
    assert len(out) > 5000, f'너무 적어요: {len(out)}곳'
    with open('parking.json', 'w', encoding='utf-8') as f:
        f.write('{"at":"%s","list":[\n%s\n]}\n' % (at, ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out)))
    print(len(out), '곳', at)

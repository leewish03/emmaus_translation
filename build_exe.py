import os
import sys
import PyInstaller.__main__
from pathlib import Path
import shutil

bhs4_dir = Path(__file__).resolve().parent
bhs3_dir = bhs4_dir.parent / "BHS3"

# 1. 빌드 폴더 준비
release_dir = bhs4_dir / "release"
if release_dir.exists():
    shutil.rmtree(release_dir)
release_dir.mkdir(exist_ok=True)

# 2. PyInstaller 실행
separator = ';' if os.name == 'nt' else ':'
PyInstaller.__main__.run([
    str(bhs4_dir / "bhs4_api.py"),
    '--name=BHS4_Studio',
    '--noconsole',  # 콘솔창 숨기기
    '--onefile',    # 단일 실행 파일로 묶기
    f'--add-data={bhs4_dir / "dist"}{separator}dist', # React 빌드 파일 포함
    '--clean',
    '--distpath=' + str(release_dir),
    '--workpath=' + str(bhs4_dir / 'build_tmp')
])

print("\n🎉 빌드 완료! release/BHS4_Studio.exe 파일이 생성되었습니다.")

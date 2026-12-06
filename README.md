HEAD-ON 0.76.49 테스트 빌드입니다. 소스는 `301bd38b5220474c614e56299e501574d71a44bd`입니다.

- C++ 전투 라이브러리를 고정된 godot-cpp로 다시 빌드했습니다. Windows 릴리스 엔진의 같은 테스트에서 기존 DLL은 `Node2D`, `RefCounted`, `RandomNumberGenerator` 바인딩 오류를 냈고, 교체한 DLL에서는 오류가 없었습니다.
- 아드리아해 함선 정리, 성능 진단, 음악 로딩, 출격 준비 개선과 파일럿 및 원화 PR을 포함합니다.
- Android APK는 0.76.44 C++ Test 설치본과 같은 패키지 및 서명을 사용합니다. C++ 변경은 APK 안에 포함되므로 이 APK로 기존 C++ Test 앱을 업데이트할 수 있습니다.
- Windows ZIP을 풀고 같은 폴더의 `HEAD-ON-0.76.49.exe`를 실행합니다.

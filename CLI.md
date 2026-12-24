# NSCP · Краткий справочник CLI

[Лабораторная Huawei Datacom](https://sabithanov.github.io/nscp-network-lab/) · [Песочница eNSP](https://sabithanov.github.io/nscp-network-lab/#sandbox) · [Редактор Cisco](https://sabithanov.github.io/nscp-network-lab/#cisco) · [Редактор Huawei](https://sabithanov.github.io/nscp-network-lab/#huawei)

Команды выполняются на выбранном виртуальном устройстве. Вкладки сохраняют собственный режим и историю. Для каждого ключевого слова можно набрать начало. Имена, IP-адреса и номера интерфейсов указывайте полностью.

| Действие | Клавиша |
| --- | --- |
| Подсказки в текущем режиме | `?` |
| Продолжения после ключевого слова | Пробел, затем `?` |
| Дополнить текущее слово | Tab |
| Выполнить строку | Enter |
| История устройства | ↑ и ↓ |
| Выйти из конфигурации | Ctrl+Z |
| Выполнить блок из нескольких строк | Вставить в строку CLI |

Если написанное допускает несколько вариантов, допишите ещё одну букву. Попробуйте `dis i?`, затем `dis ip ?`. В лабораторной кнопка «Тренировка · Tab и ?» выключает подсказки. В задании преподавателя подсказки могут быть отключены заранее. Вставка нескольких строк выполняет блок сразу, поэтому сверяйте выбранное устройство и текущий режим. Используйте только учебные данные.

## Huawei Datacom

Нажмите D1 или выберите D1 на схеме. В начальном режиме приглашение выглядит как `<D1>`. Вставьте блок, чтобы настроить первый транк и посмотреть его параметры.

```text
sy
v b 111 112 50
int g0/0/1
p l t
p t a v 111 112 50
dis th
q
dis po v
ret
```

Это часть первого задания. Чтобы получить баллы за него, нужно также настроить остальные указанные порты на D1, D2, A1 и A2. Список условий открывается кнопкой «Задачи».

| Сокращение | Полная запись | Где вводить |
| --- | --- | --- |
| `sy` или `sys` | `system-view` | Пользовательский режим |
| `dis cu` | `display current-configuration` | Любой режим |
| `dis cu int g0/0/1` | `display current-configuration interface GigabitEthernet0/0/1` | Любой режим |
| `dis ip int b` | `display ip interface brief` | Любой режим |
| `dis ip rou` | `display ip routing-table` | Любой режим |
| `dis os pe b` | `display ospf peer brief` | Любой режим |
| `dis stp b` | `display stp brief` | Коммутатор |
| `dis vr b` | `display vrrp brief` | Любой режим |
| `dis et 1` | `display eth-trunk 1` | Коммутатор |
| `v b 10 20` | `vlan batch 10 20` | Системный режим |
| `int e0/0/1` | `interface Ethernet0/0/1` | A1 или A2 |
| `int vl 111` | `interface Vlanif111` | После создания VLAN |
| `int lo 50` | `interface LoopBack50` | Системный режим |
| `p l a` | `port link-type access` | Интерфейс коммутатора |
| `p d v 111` | `port default vlan 111` | Порт доступа |
| `p l t` | `port link-type trunk` | Интерфейс коммутатора |
| `p t a v 111 112` | `port trunk allow-pass vlan 111 112` | Транк |
| `un p t a v 112` | `undo port trunk allow-pass vlan 112` | Транк |
| `un sh` | `undo shutdown` | Интерфейс |
| `ip ad 10.1.1.101 30` | `ip address 10.1.1.101 30` | Маршрутизируемый интерфейс |
| `os 1 ro 50.1.1.1` | `ospf 1 router-id 50.1.1.1` | Системный режим |
| `ar 0` | `area 0` | Процесс OSPF |
| `net 10.1.1.100 0.0.0.3` | `network 10.1.1.100 0.0.0.3` | Область OSPF |
| `dh en` | `dhcp enable` | Системный режим |
| `dh sel r` | `dhcp select relay` | Интерфейс |
| `dh r ser 172.16.128.67` | `dhcp relay server-ip 172.16.128.67` | Интерфейс |
| `q` | `quit` | На уровень выше |
| `ret` | `return` | Вернуться в пользовательский режим |
| `sa` | `save` | Пользовательский режим |

`save` записывает конфигурацию виртуального устройства. `dis sa` показывает сохранённую версию. `reboot` в лабораторной восстанавливает этот снимок и отменяет последующие изменения на устройстве. Кнопка «Сохранить» сохраняет всю работу в браузере. Количество доступных команд зависит от режима и устройства.

## Редактор Cisco / Huawei

Откройте «Офисная сеть» и дважды нажмите SW2. Блок для Cisco добавляет VLAN 20 на транк, сохраняя VLAN 10.

```text
en
conf t
int gi1/0/25
sw tr al vl ad 20
do sh int tr
end
wr
```

Для Huawei в той же работе используется другой номер интерфейса.

```text
sy
int ge0/0/25
p t a v 20
dis po v
ret
```

| Cisco | Полная запись |
| --- | --- |
| `en` | `enable` |
| `conf t` | `configure terminal` |
| `sw mo ac` | `switchport mode access` |
| `sw ac vl 10` | `switchport access vlan 10` |
| `sw mo tr` | `switchport mode trunk` |
| `sw tr al vl ad 20` | `switchport trunk allowed vlan add 20` |
| `no sh` | `no shutdown` |
| `sh ru` | `show running-config` |
| `sh vl br` | `show vlan brief` |
| `sh ip int br` | `show ip interface brief` |
| `sh ip ro` | `show ip route` |
| `sh ip os ne` | `show ip ospf neighbor` |
| `sh ip dh bi` | `show ip dhcp binding` |
| `wr` | `write` |

Проверки IP, DHCP и OSPF в этом редакторе выполняются на маршрутизаторах. На ПК используйте `ipconfig`, `ipconfig /renew`, `ping` и `tracert`. В редакторе и лабораторной Datacom разные наборы устройств и команд. Обе среды моделируют учебные сценарии. Связи с реальным оборудованием нет.

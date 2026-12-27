<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function output(int $code, array $data): never {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
function valid_text(mixed $v, int $limit): bool { return is_string($v) && trim($v) !== '' && mb_strlen($v)<= $limit; }
function positive(mixed $v, int $max=100000): bool { return is_int($v) && $v > 0 && $v <= $max; }
function dt(string $v): string { return str_replace(' ','T',$v); }
function all_orders(PDO $pdo): array {
    $ordered=$pdo->query('SELECT * FROM shopping_requests ORDER BY created_at DESC,id DESC')->fetchAll(PDO::FETCH_ASSOC);
    $items=$pdo->query('SELECT request_id,name,quantity FROM request_items ORDER BY id')->fetchAll(PDO::FETCH_ASSOC);
    $messages=$pdo->query('SELECT id,request_id,sender_id,message,created_at FROM order_messages ORDER BY created_at,id')->fetchAll(PDO::FETCH_ASSOC);
    $byItems=[];$byMessages=[];
    foreach($items as $i){$byItems[$i['request_id']][]=['name'=>$i['name'],'quantity'=>$i['quantity']];}
    foreach($messages as $m){$byMessages[$m['request_id']][]=['id'=>$m['id'],'sender'=>(int)$m['sender_id']===1?'customer':'partner','text'=>$m['message'],'at'=>dt($m['created_at'])];}
    $out=[]; foreach($ordered as $r){$out[]=[
        'id'=>$r['id'],'items'=>$byItems[$r['id']]??[],'area'=>$r['area'],'market'=>$r['market'],
        'budget'=>(int)$r['budget'],'offeredFee'=>(int)$r['offered_fee'],'counterFee'=>$r['counter_fee']===null?null:(int)$r['counter_fee'],
        'agreedFee'=>$r['agreed_fee']===null?null:(int)$r['agreed_fee'],'receiptTotal'=>$r['receipt_total']===null?null:(int)$r['receipt_total'],
        'receiptNote'=>$r['receipt_note'],'stage'=>$r['stage'],'pin'=>$r['delivery_pin'],
        'cashReceived'=>(bool)$r['cash_received'],'rating'=>$r['rating']===null?null:(int)$r['rating'],'createdAt'=>dt($r['created_at']),
        'messages'=>$byMessages[$r['id']]??[]
    ];}
    return $out;
}
function request_row(PDO $pdo,string $id):array{
    $s=$pdo->prepare('SELECT * FROM shopping_requests WHERE id=? FOR UPDATE');$s->execute([$id]);$o=$s->fetch(PDO::FETCH_ASSOC);
    if(!$o)throw new InvalidArgumentException('Request not found.');return $o;
}
function require_stage(array $o,array $stages):void{if(!in_array($o['stage'],$stages,true))throw new InvalidArgumentException('This action is not available for the current order.');}
function update_stage(PDO $pdo,string $id,string $stage):void{$s=$pdo->prepare('UPDATE shopping_requests SET stage=? WHERE id=?');$s->execute([$stage,$id]);}
try {
    $configPath=getenv('SADDARGO_DB_CONFIG') ?: 'D:/SaddarGo/config/local-db.php';
    if(!is_file($configPath))output(503,['error'=>'Database configuration missing.']);
    $cfg=require $configPath;
    $pdo=new PDO($cfg['dsn'],$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
    $route=$_GET['route']??'';
    if($_SERVER['REQUEST_METHOD']==='GET'&&$route==='orders')output(200,['orders'=>all_orders($pdo),'mode'=>'shared-demo']);
    if($_SERVER['REQUEST_METHOD']!=='POST'||$route!=='action')output(404,['error'=>'Endpoint not found.']);
    if(!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'))output(415,['error'=>'JSON required.']);
    $raw=file_get_contents('php://input',false,null,0,32769);if(strlen($raw)>32768)output(413,['error'=>'Request too large.']);
    $body=json_decode($raw,true,32,JSON_THROW_ON_ERROR);$role=$body['role']??null;$a=$body['action']??null;
    if(!in_array($role,['customer','partner'],true)||!is_array($a)||!is_string($a['type']??null))output(400,['error'=>'Valid demo role and action required.']);
    $type=$a['type'];
    $allowed=$role==='customer'?['create','accept','cancel','rate','chat']:['offer','shop','receipt','travel','deliver','chat'];
    if(!in_array($type,$allowed,true))output(403,['error'=>'This action is not available for this demo role.']);
    $pdo->beginTransaction();
    if($type==='create'){
        $v=$a['input']??null;
        if(!is_array($v)||!valid_text($v['area']??null,100)||!valid_text($v['market']??null,100)||!positive($v['budget']??null)||!positive($v['offeredFee']??null)||!is_array($v['items']??null)||count($v['items'])===0||count($v['items'])>30)throw new InvalidArgumentException('Enter valid items, area, budget and delivery fee.');
        foreach($v['items'] as $i){if(!is_array($i)||!valid_text($i['name']??null,100)||!valid_text($i['quantity']??null,40))throw new InvalidArgumentException('Enter an item and quantity for every row.');}
        $id='SG-'.strtoupper(bin2hex(random_bytes(5)));$pin=(string)random_int(1000,9999);
        $s=$pdo->prepare('INSERT INTO shopping_requests(id,customer_id,area,market,budget,offered_fee,delivery_pin) VALUES(?,1,?,?,?,?,?)');
        $s->execute([$id,trim($v['area']),trim($v['market']),$v['budget'],$v['offeredFee'],$pin]);
        $s=$pdo->prepare('INSERT INTO request_items(request_id,name,quantity) VALUES(?,?,?)');
        foreach($v['items'] as $i){$s->execute([$id,trim($i['name']),trim($i['quantity'])]);}
    }else{
        $id=$body['id']??'';if(!valid_text($id,24))throw new InvalidArgumentException('Request ID required.');
        $o=request_row($pdo,$id);
        switch($type){
        case 'offer':
            require_stage($o,['open','offered']);if(!positive($a['fee']??null))throw new InvalidArgumentException('Invalid delivery fee.');
            $s=$pdo->prepare("UPDATE shopping_requests SET counter_fee=?,stage='offered' WHERE id=?");$s->execute([$a['fee'],$id]);break;
        case 'accept':
            require_stage($o,['offered']);if($o['counter_fee']===null)throw new InvalidArgumentException('No offer to accept.');
            $s=$pdo->prepare("UPDATE shopping_requests SET partner_id=2,agreed_fee=counter_fee,stage='matched' WHERE id=?");$s->execute([$id]);break;
        case 'shop': require_stage($o,['matched']);update_stage($pdo,$id,'shopping');break;
        case 'receipt':
            require_stage($o,['shopping']);if(!positive($a['amount']??null,(int)$o['budget'])||!valid_text($a['detail']??null,160))throw new InvalidArgumentException('Receipt total must be within the approved shopping budget (with a receipt reference).');
            $s=$pdo->prepare("UPDATE shopping_requests SET receipt_total=?,receipt_note=?,stage='purchased' WHERE id=?");$s->execute([$a['amount'],trim($a['detail']),$id]);break;
        case 'travel': require_stage($o,['purchased']);update_stage($pdo,$id,'enroute');break;
        case 'deliver':
            require_stage($o,['enroute']);if(!is_string($a['pin']??null)||!hash_equals($o['delivery_pin'],$a['pin']))throw new InvalidArgumentException('Incorrect delivery PIN.');
            if(($a['cashReceived']??false)!==true)throw new InvalidArgumentException('Confirm full cash received first.');
            $s=$pdo->prepare("UPDATE shopping_requests SET cash_received=1,stage='delivered' WHERE id=?");$s->execute([$id]);break;
        case 'cancel': require_stage($o,['open','offered']);update_stage($pdo,$id,'cancelled');break;
        case 'rate':
            require_stage($o,['delivered']);if(!positive($a['rating']??null,5))throw new InvalidArgumentException('Rating must be 1 to 5.');
            $s=$pdo->prepare('UPDATE shopping_requests SET rating=? WHERE id=?');$s->execute([$a['rating'],$id]);break;
        case 'chat':
            require_stage($o,['matched','shopping','purchased','enroute']);
            if(($a['sender']??null)!==$role||!valid_text($a['text']??null,500))throw new InvalidArgumentException('Invalid chat sender or message.');
            $s=$pdo->prepare('INSERT INTO order_messages(id,request_id,sender_id,message) VALUES(?,?,?,?)');$s->execute([bin2hex(random_bytes(16)),$id,$role==='customer'?1:2,trim($a['text'])]);break;
        default:throw new InvalidArgumentException('Unknown action.');
        }
    }
    $pdo->commit();output(200,['orders'=>all_orders($pdo),'orderId'=>$id]);
} catch (InvalidArgumentException | JsonException $e) {
    if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();output(400,['error'=>$e->getMessage()]);
} catch(Throwable $e) {
    if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();error_log('SaddarGo demo API: '.$e->getMessage());output(503,['error'=>'Shared database unavailable. Check XAMPP.']);
}

<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function output(int $code, array $data): never {
    http_response_code($code);echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);exit;
}
function valid_text(mixed $v,int $limit):bool{return is_string($v)&&trim($v)!==''&&mb_strlen($v)<=$limit;}
function positive(mixed $v,int $max=100000):bool{return is_int($v)&&$v>0&&$v<=$max;}
function dt(string $v):string{return str_replace(' ','T',$v);}
require_once __DIR__.'/auth.php';
function all_orders(PDO $pdo,array $user):array{
    $uid=(int)$user['id'];$customer=$user['role']==='customer';
    $s=$pdo->prepare($customer
      ? 'SELECT r.* FROM shopping_requests r WHERE r.customer_id=? ORDER BY r.created_at DESC,r.id DESC'
      : "SELECT r.* FROM shopping_requests r JOIN demo_users u ON u.id=r.customer_id WHERE u.password_hash IS NOT NULL AND (r.partner_id=? OR (r.stage='open' AND r.partner_id IS NULL)) ORDER BY r.created_at DESC,r.id DESC");
    $s->execute([$uid]);$ordered=$s->fetchAll(PDO::FETCH_ASSOC);
    $i=$pdo->prepare('SELECT name,quantity FROM request_items WHERE request_id=? ORDER BY id');
    $m=$pdo->prepare('SELECT m.id,u.role,m.message,m.created_at FROM order_messages m JOIN demo_users u ON u.id=m.sender_id WHERE m.request_id=? ORDER BY m.created_at,m.id');
    $out=[];foreach($ordered as $r){
        $i->execute([$r['id']]);$items=$i->fetchAll(PDO::FETCH_ASSOC);$messages=[];
        if($customer||(int)$r['partner_id']===$uid){$m->execute([$r['id']]);foreach($m->fetchAll(PDO::FETCH_ASSOC) as $msg){$messages[]=['id'=>$msg['id'],'sender'=>$msg['role'],'text'=>$msg['message'],'at'=>dt($msg['created_at'])];}}
        $out[]=['id'=>$r['id'],'items'=>$items,'area'=>$r['area'],'market'=>$r['market'],
          'budget'=>(int)$r['budget'],'offeredFee'=>(int)$r['offered_fee'],'counterFee'=>$r['counter_fee']===null?null:(int)$r['counter_fee'],
          'agreedFee'=>$r['agreed_fee']===null?null:(int)$r['agreed_fee'],'receiptTotal'=>$r['receipt_total']===null?null:(int)$r['receipt_total'],
          'receiptNote'=>$r['receipt_note'],'stage'=>$r['stage'],'pin'=>$customer?$r['delivery_pin']:'',
          'cashReceived'=>(bool)$r['cash_received'],'rating'=>$r['rating']===null?null:(int)$r['rating'],'createdAt'=>dt($r['created_at']),'messages'=>$messages];
    }return $out;
}
function request_row(PDO $pdo,string $id):array{
    $s=$pdo->prepare('SELECT r.*,u.password_hash IS NOT NULL AS registered_customer FROM shopping_requests r JOIN demo_users u ON u.id=r.customer_id WHERE r.id=? FOR UPDATE');$s->execute([$id]);$o=$s->fetch(PDO::FETCH_ASSOC);
    if(!$o)throw new InvalidArgumentException('Request not found.');return $o;
}
function require_stage(array $o,array $stages):void{if(!in_array($o['stage'],$stages,true))throw new InvalidArgumentException('This action is not available for the current order.');}
function update_stage(PDO $pdo,string $id,string $stage):void{$pdo->prepare('UPDATE shopping_requests SET stage=? WHERE id=?')->execute([$stage,$id]);}
try{
    $configPath=getenv('SADDARGO_DB_CONFIG')?:'D:/SaddarGo/config/local-db.php';
    if(!is_file($configPath))output(503,['error'=>'Database configuration missing.']);
    $cfg=require $configPath;$pdo=new PDO($cfg['dsn'],$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
    $route=$_GET['route']??'';
    if(in_array($route,['session','register','login','logout'],true))auth_route($pdo,$route);
    start_auth();$user=auth_user($pdo);$role=$user['role'];$uid=(int)$user['id'];
    if($_SERVER['REQUEST_METHOD']==='GET'&&$route==='orders')output(200,['orders'=>all_orders($pdo,$user),'mode'=>'authenticated']);
    if($_SERVER['REQUEST_METHOD']!=='POST'||$route!=='action')output(404,['error'=>'Endpoint not found.']);
    $body=json_body();$a=$body['action']??null;
    if(!is_array($a)||!is_string($a['type']??null))output(400,['error'=>'Valid action required.']);
    $type=$a['type'];$allowed=$role==='customer'?['create','accept','cancel','rate','chat']:['offer','shop','receipt','travel','deliver','chat'];
    if(!in_array($type,$allowed,true))output(403,['error'=>'This action is not available for your account.']);
    $pdo->beginTransaction();
    if($type==='create'){
        $v=$a['input']??null;
        if(!is_array($v)||!valid_text($v['area']??null,100)||!valid_text($v['market']??null,100)||!positive($v['budget']??null)||!positive($v['offeredFee']??null)||!is_array($v['items']??null)||count($v['items'])===0||count($v['items'])>30)throw new InvalidArgumentException('Enter valid items, area, budget and delivery fee.');
        foreach($v['items'] as $i){if(!is_array($i)||!valid_text($i['name']??null,100)||!valid_text($i['quantity']??null,40))throw new InvalidArgumentException('Enter an item and quantity for every row.');}
        $id='SG-'.strtoupper(bin2hex(random_bytes(5)));$pin=(string)random_int(1000,9999);
        $pdo->prepare('INSERT INTO shopping_requests(id,customer_id,area,market,budget,offered_fee,delivery_pin) VALUES(?,?,?,?,?,?,?)')->execute([$id,$uid,trim($v['area']),trim($v['market']),$v['budget'],$v['offeredFee'],$pin]);
        $s=$pdo->prepare('INSERT INTO request_items(request_id,name,quantity) VALUES(?,?,?)');foreach($v['items'] as $i)$s->execute([$id,trim($i['name']),trim($i['quantity'])]);
    }else{
        $id=$body['id']??'';if(!valid_text($id,24))throw new InvalidArgumentException('Request ID required.');$o=request_row($pdo,$id);
        $allowedAccess=$role==='customer'?(int)$o['customer_id']===$uid:($o['registered_customer'] && ((int)$o['partner_id']===$uid||($type==='offer'&&$o['stage']==='open'&&$o['partner_id']===null)));
        if(!$allowedAccess){$pdo->rollBack();output(403,['error'=>'You do not have access to this request.']);}
        switch($type){
        case 'offer':
            require_stage($o,['open','offered']);if(!positive($a['fee']??null))throw new InvalidArgumentException('Invalid delivery fee.');
            $pdo->prepare("UPDATE shopping_requests SET partner_id=?,counter_fee=?,stage='offered' WHERE id=?")->execute([$uid,$a['fee'],$id]);break;
        case 'accept':
            require_stage($o,['offered']);if($o['counter_fee']===null||$o['partner_id']===null)throw new InvalidArgumentException('No offer to accept.');
            $pdo->prepare("UPDATE shopping_requests SET agreed_fee=counter_fee,stage='matched' WHERE id=?")->execute([$id]);break;
        case 'shop':require_stage($o,['matched']);update_stage($pdo,$id,'shopping');break;
        case 'receipt':
            require_stage($o,['shopping']);if(!positive($a['amount']??null,(int)$o['budget'])||!valid_text($a['detail']??null,160))throw new InvalidArgumentException('Receipt total must be within the approved shopping budget (with a receipt reference).');
            $pdo->prepare("UPDATE shopping_requests SET receipt_total=?,receipt_note=?,stage='purchased' WHERE id=?")->execute([$a['amount'],trim($a['detail']),$id]);break;
        case 'travel':require_stage($o,['purchased']);update_stage($pdo,$id,'enroute');break;
        case 'deliver':
            require_stage($o,['enroute']);if(!is_string($a['pin']??null)||!hash_equals($o['delivery_pin'],$a['pin']))throw new InvalidArgumentException('Incorrect delivery PIN.');
            if(($a['cashReceived']??false)!==true)throw new InvalidArgumentException('Confirm full cash received first.');
            $pdo->prepare("UPDATE shopping_requests SET cash_received=1,stage='delivered' WHERE id=?")->execute([$id]);break;
        case 'cancel':require_stage($o,['open','offered']);update_stage($pdo,$id,'cancelled');break;
        case 'rate':
            require_stage($o,['delivered']);if(!positive($a['rating']??null,5))throw new InvalidArgumentException('Rating must be 1 to 5.');
            $pdo->prepare('UPDATE shopping_requests SET rating=? WHERE id=?')->execute([$a['rating'],$id]);break;
        case 'chat':
            require_stage($o,['matched','shopping','purchased','enroute']);
            if(!valid_text($a['text']??null,500))throw new InvalidArgumentException('Invalid chat message.');
            $pdo->prepare('INSERT INTO order_messages(id,request_id,sender_id,message) VALUES(?,?,?,?)')->execute([bin2hex(random_bytes(16)),$id,$uid,trim($a['text'])]);break;
        default:throw new InvalidArgumentException('Unknown action.');
        }
    }
    $pdo->commit();output(200,['orders'=>all_orders($pdo,$user),'orderId'=>$id]);
}catch(InvalidArgumentException|JsonException $e){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();output(400,['error'=>$e->getMessage()]);}
catch(Throwable $e){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();error_log('SaddarGo API: '.$e->getMessage());output(503,['error'=>'Shared database unavailable. Check XAMPP.']);}
